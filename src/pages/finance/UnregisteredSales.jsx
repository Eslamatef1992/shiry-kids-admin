import React, { useEffect, useState, useRef } from 'react';
import { Table, Button, Modal, Form, Input, DatePicker, InputNumber, Space, message, Popconfirm, Upload, Divider } from 'antd';
import { PlusOutlined, DeleteOutlined, UploadOutlined, DownloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../../api/axios';

export default function UnregisteredSales() {
  const [data, setData]         = useState([]);
  const [meta, setMeta]         = useState({});
  const [loading, setLoading]   = useState(false);
  const [modal, setModal]       = useState(false);
  const [csvModal, setCsvModal] = useState(false);
  const [filters, setFilters]   = useState({});
  const [form] = Form.useForm();

  const load = (page = 1) => {
    setLoading(true);
    api.get('/admin/finance/unregistered-sales', { params: { ...filters, page, limit: 50 } })
      .then(r => { setData(r.data.data); setMeta(r.data.meta); })
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [filters]);

  const save = async (values) => {
    try {
      await api.post('/admin/finance/unregistered-sales', {
        ...values,
        date: values.date.format('YYYY-MM-DD'),
      });
      message.success('Sale recorded'); setModal(false); form.resetFields(); load();
    } catch (e) { message.error(e.response?.data?.message || 'Error'); }
  };

  const del = async (id) => {
    await api.delete(`/admin/finance/unregistered-sales/${id}`);
    message.success('Deleted'); load();
  };

  const handleCSV = async (file) => {
    import('xlsx').then(async XLSX => {
      const buffer = await file.arrayBuffer();
      const wb  = XLSX.read(buffer);
      const ws  = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws);
      if (!rows.length) { message.error('No data found in file'); return; }
      try {
        const res = await api.post('/admin/finance/unregistered-sales/import', { rows });
        message.success(`Imported ${res.data.count} records`);
        setCsvModal(false); load();
      } catch (e) { message.error(e.response?.data?.message || 'Import failed'); }
    });
    return false; // prevent antd auto upload
  };

  const downloadTemplate = () => {
    import('xlsx').then(XLSX => {
      const ws = XLSX.utils.json_to_sheet([{
        date: '2026-11-01', coupon_name: 'Example Coupon', vendor_name: 'Vendor Co.',
        quantity: 2, unit_price: 5.000, notes: 'Cash sale',
      }]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Sales');
      XLSX.writeFile(wb, 'unregistered_sales_template.xlsx');
    });
  };

  const cols = [
    { title: 'Date', dataIndex: 'date', width: 110 },
    { title: 'Coupon Name', dataIndex: 'coupon_name' },
    { title: 'Vendor', dataIndex: 'vendor_name', render: v => v || '—' },
    { title: 'Qty', dataIndex: 'quantity', align:'center' },
    { title: 'Unit Price (KD)', dataIndex: 'unit_price', align:'right',
      render: v => parseFloat(v||0).toFixed(3) },
    { title: 'Total (KD)', dataIndex: 'total', align:'right',
      render: v => <strong style={{ color:'#237804' }}>{parseFloat(v||0).toFixed(3)}</strong> },
    { title: 'Notes', dataIndex: 'notes', render: v => v || '—' },
    { title: 'Added By', render: (_, r) => r.creator?.name || '—' },
    { title: '', render: (_, r) => (
      <Popconfirm title="Delete this record?" onConfirm={() => del(r.id)}>
        <Button size="small" danger icon={<DeleteOutlined />} />
      </Popconfirm>
    )},
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
        <div>
          <h2 style={{ fontWeight:800, marginBottom:0 }}>Unregistered Sales</h2>
          {meta.total_amount !== undefined && (
            <span style={{ color:'#52c41a', fontWeight:600 }}>Total: {parseFloat(meta.total_amount).toFixed(3)} KD</span>
          )}
        </div>
        <Space>
          <Button icon={<UploadOutlined />} onClick={() => setCsvModal(true)}>Import CSV / Excel</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); setModal(true); }}>
            Add Sale
          </Button>
        </Space>
      </div>

      <Table
        dataSource={data}
        columns={cols}
        rowKey="id"
        loading={loading}
        pagination={{ current: meta.page, total: meta.total, pageSize: 50, onChange: load }}
        summary={rows => {
          const total = rows.reduce((s,r) => s + parseFloat(r.total||0), 0);
          return (
            <Table.Summary.Row>
              <Table.Summary.Cell colSpan={5}><strong>Page Total</strong></Table.Summary.Cell>
              <Table.Summary.Cell align="right">
                <strong style={{ color:'#237804' }}>{total.toFixed(3)} KD</strong>
              </Table.Summary.Cell>
              <Table.Summary.Cell colSpan={3} />
            </Table.Summary.Row>
          );
        }}
      />

      {/* Add Sale Modal */}
      <Modal title="Record Unregistered Sale" open={modal} onCancel={() => setModal(false)}
        onOk={() => form.submit()} okText="Save" width={480}>
        <Form form={form} layout="vertical" onFinish={save}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Form.Item name="date" label="Date" rules={[{required:true}]}>
              <DatePicker style={{ width:'100%' }} defaultValue={dayjs()} />
            </Form.Item>
            <Form.Item name="coupon_name" label="Coupon Name" rules={[{required:true}]}>
              <Input placeholder="e.g. Burger King 50%" />
            </Form.Item>
            <Form.Item name="vendor_name" label="Vendor Name">
              <Input placeholder="optional" />
            </Form.Item>
            <Form.Item name="quantity" label="Quantity" rules={[{required:true}]} initialValue={1}>
              <InputNumber min={1} style={{ width:'100%' }} />
            </Form.Item>
            <Form.Item name="unit_price" label="Unit Price (KD)" rules={[{required:true}]}>
              <InputNumber min={0} precision={3} step={0.5} style={{ width:'100%' }} />
            </Form.Item>
          </div>
          <Form.Item name="notes" label="Notes">
            <Input.TextArea rows={2} placeholder="Any notes…" />
          </Form.Item>
        </Form>
      </Modal>

      {/* CSV Import Modal */}
      <Modal title="Import from Excel / CSV" open={csvModal} onCancel={() => setCsvModal(false)} footer={null} width={480}>
        <p>Upload an Excel or CSV file. Required columns: <strong>date, coupon_name, quantity, unit_price</strong>. Optional: vendor_name, notes.</p>
        <Button icon={<DownloadOutlined />} onClick={downloadTemplate} style={{ marginBottom:16 }}>
          Download Template
        </Button>
        <Upload.Dragger
          accept=".xlsx,.xls,.csv"
          beforeUpload={handleCSV}
          showUploadList={false}
        >
          <p className="ant-upload-drag-icon"><UploadOutlined /></p>
          <p>Click or drag file here to import</p>
        </Upload.Dragger>
      </Modal>
    </div>
  );
}
