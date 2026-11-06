import React, { useEffect, useState, useRef } from 'react';
import { Table, Tag, Select, Space, Button, Modal, Descriptions, message, Spin, Divider, Input, Popover } from 'antd';
import { EyeOutlined, PrinterOutlined, FileExcelOutlined, FilePdfOutlined, QrcodeOutlined, SearchOutlined, RollbackOutlined } from '@ant-design/icons';
import api from '../../api/axios';
import { printOrder } from '../../utils/printOrder';
import { useLang } from '../../contexts/LangContext';

const STATUS_COLOR = { processing:'blue', shipped:'orange', arrived:'green', cancelled:'red' };
const PAY_COLOR    = { paid:'green', pending:'orange', failed:'red', refunded:'purple' };

function getOrderType(items = []) {
  const hasCoupon  = items.some(i => i.type === 'coupon');
  const hasProduct = items.some(i => i.type === 'product');
  if (hasCoupon && hasProduct) return 'Mixed';
  if (hasCoupon)  return 'Coupon';
  if (hasProduct) return 'Product';
  return '—';
}

function getVendors(items = []) {
  const names = [...new Set(items.map(i => i.vendor_name || i.vendor?.name).filter(Boolean))];
  return names.length ? names.join(', ') : '—';
}

function exportExcel(data) {
  import('xlsx').then(XLSX => {
    const rows = data.map(r => ({
      'Order #':       r.order_number,
      'Customer':      r.user?.name || '—',
      'Phone':         r.user?.phone || '—',
      'Vendor':        getVendors(r.items),
      'Type':          getOrderType(r.items),
      'Total (KD)':    r.total,
      'Payment':       r.payment_method?.toUpperCase(),
      'Pay Status':    r.payment_status,
      'Order Status':  r.order_status,
      'Date':          r.createdAt ? new Date(r.createdAt).toLocaleString() : '—',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Orders');
    XLSX.writeFile(wb, `orders_${new Date().toISOString().slice(0,10)}.xlsx`);
  });
}

function exportPDF(data) {
  import('jspdf').then(({ jsPDF }) => {
    import('jspdf-autotable').then(() => {
      const doc = new jsPDF({ orientation: 'landscape' });
      doc.text('Orders', 14, 14);
      doc.autoTable({
        startY: 20,
        head: [['Order #','Customer','Phone','Vendor','Type','Total','Payment','Pay Status','Order Status','Date']],
        body: data.map(r => [
          r.order_number,
          r.user?.name || '—',
          r.user?.phone || '—',
          getVendors(r.items),
          getOrderType(r.items),
          `${r.total} KD`,
          r.payment_method?.toUpperCase(),
          r.payment_status,
          r.order_status,
          r.createdAt ? new Date(r.createdAt).toLocaleString() : '—',
        ]),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [255, 56, 60] },
      });
      doc.save(`orders_${new Date().toISOString().slice(0,10)}.pdf`);
    });
  });
}

const BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || '';
const STATUS_TAG = { unassigned: 'default', assigned: 'blue', used: 'green' };

export default function OrderList() {
  const { t } = useLang();
  const [data, setData]       = useState([]);
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [filters, setFilters]  = useState({});
  const [orderTypeFilter, setOrderTypeFilter] = useState('');
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundLoading, setRefundLoading] = useState(false);

  const load = () => api.get('/admin/orders', { params: filters }).then(r => setData(r.data.data));
  useEffect(() => { load(); }, [filters]);

  const openDetail = async (row) => {
    setSelected(row);
    setDetailLoading(true);
    try {
      const type = row.is_guest ? 'guest_order' : 'order';
      const res = await api.get(`/admin/orders/${row.id}`, { params: { type } });
      setSelected(res.data.data);
    } catch (_) {} finally {
      setDetailLoading(false);
    }
  };

  const updateStatus = async (id, field, val) => {
    await api.patch(`/admin/orders/${id}`, { [field]: val });
    message.success('Updated'); load();
  };

  const doRefund = async (refund_coupons) => {
    setRefundLoading(true);
    try {
      const type = refundTarget.is_guest ? 'guest' : 'order';
      await api.post(`/admin/orders/${refundTarget.id}/refund`, { type, refund_coupons });
      message.success(refund_coupons ? 'Refunded & coupons released' : 'Amount refunded');
      setRefundTarget(null);
      load();
    } catch (e) {
      message.error(e.response?.data?.message || 'Refund failed');
    } finally {
      setRefundLoading(false);
    }
  };

  const filtered = orderTypeFilter
    ? data.filter(r => getOrderType(r.items) === orderTypeFilter)
    : data;

  const cols = [
    { title: t('orderNumber'), dataIndex: 'order_number', render: n => <strong>{n}</strong> },
    { title: t('customer'), render: r => (
      <span>
        <div style={{fontWeight:600}}>{r.user?.name || r.name || '—'}{r.is_guest ? <Tag color="default" style={{marginLeft:4,fontSize:10}}>Guest</Tag> : null}</div>
        <div style={{color:'#888',fontSize:12}}>{r.user?.phone || r.phone || ''}</div>
      </span>
    )},
    { title: 'Vendor', render: r => <span style={{fontSize:12}}>{getVendors(r.items)}</span> },
    { title: 'Type', render: r => {
      const type = getOrderType(r.items);
      const color = type === 'Coupon' ? 'purple' : type === 'Product' ? 'blue' : 'default';
      return <Tag color={color}>{type}</Tag>;
    }},
    { title: t('total'), dataIndex: 'total', render: v => `${v} KD` },
    { title: t('payment'), dataIndex: 'payment_method', render: m => m?.toUpperCase() },
    { title: 'Pay Status', dataIndex: 'payment_status', render: s => <Tag color={PAY_COLOR[s]}>{s}</Tag> },
    { title: t('orderStatus'), dataIndex: 'order_status', render: (s, r) => (
      <Select size="small" value={s} style={{width:130}}
        onChange={v => updateStatus(r.id,'order_status',v)}
        options={['processing','shipped','arrived','cancelled'].map(x=>({value:x,label:x}))} />
    )},
    { title: 'Date', dataIndex: 'createdAt', render: d => d ? new Date(d).toLocaleString() : '-' },
    { title: '', render: (_, r) => (
      <Space>
        <Button icon={<EyeOutlined />} size="small" onClick={() => openDetail(r)} />
        <Button icon={<PrinterOutlined />} size="small" onClick={() => printOrder(r)} />
        <Popover
          trigger="click"
          content={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 220 }}>
              <div style={{ fontWeight: 700, marginBottom: 4, color: '#333' }}>Choose Refund Type</div>
              <Button
                block
                icon={<RollbackOutlined />}
                onClick={() => { setRefundTarget(r); }}
                style={{ textAlign: 'left' }}
              >
                Refund Amount Only
              </Button>
              <Button
                block
                danger
                icon={<RollbackOutlined />}
                onClick={() => { setRefundTarget({ ...r, _withCoupons: true }); }}
                style={{ textAlign: 'left' }}
              >
                Refund Amount + Release Coupons
              </Button>
            </div>
          }
        >
          <Button
            icon={<RollbackOutlined />}
            size="small"
            danger
            disabled={r.payment_status === 'refunded'}
            title={r.payment_status === 'refunded' ? 'Already refunded' : 'Refund'}
          />
        </Popover>
      </Space>
    )},
  ];

  return (
    <div>
      <div style={{display:'flex',justifyContent:'space-between',marginBottom:16,flexWrap:'wrap',gap:8}}>
        <h2 style={{fontWeight:800}}>{t('orders')}</h2>
        <Space wrap>
          <Input.Search
            placeholder="Search by phone or order #"
            allowClear
            style={{width:220}}
            prefix={<SearchOutlined />}
            onSearch={v => setFilters(f=>({...f, search: v||''}))}
            onChange={e => !e.target.value && setFilters(f=>({...f, search:''}))}
          />
          <Select placeholder="Payment Status" allowClear style={{width:150}} onChange={v => setFilters(f=>({...f,payment_status:v||''}))}
            options={['paid','pending','failed','refunded'].map(x=>({value:x,label:x}))} />
          <Select placeholder="Order Status" allowClear style={{width:150}} onChange={v => setFilters(f=>({...f,order_status:v||''}))}
            options={['processing','shipped','arrived','cancelled'].map(x=>({value:x,label:x}))} />
          <Select placeholder="Order Type" allowClear style={{width:130}} onChange={v => setOrderTypeFilter(v||'')}
            options={['Coupon','Product','Mixed'].map(x=>({value:x,label:x}))} />
          <Button icon={<FileExcelOutlined />} style={{color:'#217346',borderColor:'#217346'}} onClick={() => exportExcel(filtered)}>
            Excel
          </Button>
          <Button icon={<FilePdfOutlined />} style={{color:'#FF383C',borderColor:'#FF383C'}} onClick={() => exportPDF(filtered)}>
            PDF
          </Button>
        </Space>
      </div>
      <Table dataSource={filtered} columns={cols} rowKey="id" />
      {/* Refund confirmation modal */}
      <Modal
        title={<span style={{ color: '#ff4d4f' }}><RollbackOutlined /> Confirm Refund</span>}
        open={!!refundTarget}
        onCancel={() => setRefundTarget(null)}
        footer={null}
        width={420}
      >
        {refundTarget && (
          <div>
            <p>Order <strong>{refundTarget.order_number}</strong> — Total: <strong>{refundTarget.total} KD</strong></p>
            {refundTarget._withCoupons
              ? <p style={{ color: '#ff4d4f' }}>This will refund the amount <strong>and</strong> release all assigned coupons back to available stock.</p>
              : <p>This will mark the order as refunded and decrease sales. Coupons will <strong>not</strong> be released.</p>
            }
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <Button onClick={() => setRefundTarget(null)}>Cancel</Button>
              <Button
                danger
                type="primary"
                loading={refundLoading}
                onClick={() => doRefund(!!refundTarget._withCoupons)}
              >
                Confirm Refund
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal title={`Order ${selected?.order_number}`} open={!!selected} onCancel={() => setSelected(null)} footer={null} width={680}>
        {selected && (
          <Spin spinning={detailLoading}>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="Customer">{selected.user?.name || selected.name || '—'}</Descriptions.Item>
              <Descriptions.Item label="Phone">{selected.user?.phone || selected.phone || '—'}</Descriptions.Item>
              <Descriptions.Item label="Payment">{selected.payment_method?.toUpperCase()}</Descriptions.Item>
              <Descriptions.Item label="Type">{getOrderType(selected.items)}</Descriptions.Item>
              <Descriptions.Item label="Subtotal">{selected.subtotal} KD</Descriptions.Item>
              <Descriptions.Item label="Discount">{selected.discount} KD</Descriptions.Item>
              <Descriptions.Item label="Delivery">{selected.delivery_fees} KD</Descriptions.Item>
              <Descriptions.Item label="Total"><strong>{selected.total} KD</strong></Descriptions.Item>
              <Descriptions.Item label="Items" span={2}>
                {(selected.items||[]).map((it,i) => (
                  <div key={i}>{it.name} × {it.quantity} — {it.price} KD {it.vendor_name ? `(${it.vendor_name})` : ''}</div>
                ))}
              </Descriptions.Item>
            </Descriptions>

            {(selected.coupon_qr_codes?.length > 0) && (
              <>
                <Divider orientation="left"><QrcodeOutlined /> Assigned Coupons ({selected.coupon_qr_codes.length})</Divider>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                  {selected.coupon_qr_codes.map((qr, i) => (
                    <div key={qr.id} style={{ textAlign: 'center', border: '1px solid #f0f0f0', borderRadius: 8, padding: 10, width: 150 }}>
                      <img
                        src={`${BASE}${qr.image}`}
                        alt={`QR ${i+1}`}
                        style={{ width: 100, height: 100, objectFit: 'contain' }}
                      />
                      <div style={{ fontSize: 11, marginTop: 4, color: '#555', fontWeight: 600 }}>{qr.coupon?.title || `Coupon #${qr.coupon_id}`}</div>
                      <div style={{ fontSize: 10, color: '#888' }}>{qr.code || '—'}</div>
                      <Tag color={STATUS_TAG[qr.status]} style={{ marginTop: 4, fontSize: 10 }}>{qr.status}</Tag>
                      {qr.scanned_at && (
                        <div style={{ fontSize: 10, color: '#52c41a', marginTop: 4 }}>
                          ✓ {new Date(qr.scanned_at).toLocaleString()}
                        </div>
                      )}
                      {qr.scanned_by && (
                        <div style={{ fontSize: 10, color: '#1890ff' }}>By: {qr.scanned_by}</div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </Spin>
        )}
      </Modal>
    </div>
  );
}
