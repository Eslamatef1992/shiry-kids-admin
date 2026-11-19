import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, DatePicker, Space, message, Tag, Popconfirm, Divider, InputNumber } from 'antd';
import { PlusOutlined, DeleteOutlined, MinusCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../../api/axios';

const SOURCE_COLOR = { order:'blue', guest_order:'cyan', manual:'default', unregistered:'orange' };

export default function JournalEntries() {
  const [data, setData]       = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modal, setModal]     = useState(false);
  const [filters, setFilters] = useState({});
  const [form] = Form.useForm();
  const lines = Form.useWatch('lines', form) || [];

  const totalDebit  = lines.reduce((s,l) => s + parseFloat(l?.debit  || 0), 0);
  const totalCredit = lines.reduce((s,l) => s + parseFloat(l?.credit || 0), 0);
  const balanced    = Math.abs(totalDebit - totalCredit) < 0.001;

  const load = () => {
    setLoading(true);
    api.get('/admin/finance/journal', { params: filters }).then(r => setData(r.data.data)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [filters]);
  useEffect(() => {
    api.get('/admin/finance/accounts').then(r => setAccounts(r.data.data));
  }, []);

  const save = async (values) => {
    try {
      const payload = { ...values, date: values.date.format('YYYY-MM-DD'), source: 'manual' };
      await api.post('/admin/finance/journal', payload);
      message.success('Journal entry saved'); setModal(false); form.resetFields(); load();
    } catch (e) { message.error(e.response?.data?.message || 'Error'); }
  };

  const del = async (id) => {
    await api.delete(`/admin/finance/journal/${id}`);
    message.success('Deleted'); load();
  };

  const cols = [
    { title: 'Date', dataIndex: 'date', width: 110 },
    { title: 'Reference', dataIndex: 'reference', render: v => v || '—' },
    { title: 'Description', dataIndex: 'description' },
    { title: 'Source', dataIndex: 'source', render: s => <Tag color={SOURCE_COLOR[s]}>{s}</Tag> },
    { title: 'Debit (KD)', render: (_, r) => {
      const total = (r.lines||[]).reduce((s,l) => s + parseFloat(l.debit||0), 0);
      return total.toFixed(3);
    }, align: 'right' },
    { title: 'Credit (KD)', render: (_, r) => {
      const total = (r.lines||[]).reduce((s,l) => s + parseFloat(l.credit||0), 0);
      return total.toFixed(3);
    }, align: 'right' },
    { title: 'Created By', render: (_, r) => r.creator?.name || '—' },
    { title: '', render: (_, r) => (
      <Popconfirm title="Delete this entry? This will reverse account balances." onConfirm={() => del(r.id)}>
        <Button size="small" danger icon={<DeleteOutlined />} disabled={r.source !== 'manual'} />
      </Popconfirm>
    )},
  ];

  const expandedRow = (r) => (
    <Table
      size="small"
      dataSource={r.lines || []}
      rowKey="id"
      pagination={false}
      columns={[
        { title: 'Account', render: (_, l) => `${l.account?.code} — ${l.account?.name}` },
        { title: 'Description', dataIndex: 'description', render: v => v || '—' },
        { title: 'Debit (KD)',  dataIndex: 'debit',  align:'right', render: v => parseFloat(v||0).toFixed(3) },
        { title: 'Credit (KD)', dataIndex: 'credit', align:'right', render: v => parseFloat(v||0).toFixed(3) },
      ]}
    />
  );

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:16 }}>
        <h2 style={{ fontWeight:800 }}>Journal Entries</h2>
        <Space>
          <Input.Search placeholder="Search…" allowClear style={{ width:200 }}
            onSearch={v => setFilters(f=>({...f,search:v||''}))} />
          <Select placeholder="Source" allowClear style={{ width:150 }}
            onChange={v => setFilters(f=>({...f,source:v||''}))}
            options={['order','guest_order','manual','unregistered'].map(x=>({value:x,label:x}))} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); setModal(true); }}>
            New Entry
          </Button>
        </Space>
      </div>

      <Table
        dataSource={data}
        columns={cols}
        rowKey="id"
        loading={loading}
        expandable={{ expandedRowRender: expandedRow }}
        pagination={{ pageSize: 50 }}
      />

      <Modal
        title="New Journal Entry"
        open={modal}
        onCancel={() => setModal(false)}
        onOk={() => form.submit()}
        okText="Post Entry"
        okButtonProps={{ disabled: !balanced || lines.length < 2 }}
        width={700}
      >
        <Form form={form} layout="vertical" onFinish={save}
          initialValues={{ lines: [{ account_id:null, debit:0, credit:0 }, { account_id:null, debit:0, credit:0 }] }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12 }}>
            <Form.Item name="date" label="Date" rules={[{required:true}]}>
              <DatePicker style={{ width:'100%' }} defaultValue={dayjs()} />
            </Form.Item>
            <Form.Item name="reference" label="Reference">
              <Input placeholder="e.g. ORD-001" />
            </Form.Item>
            <Form.Item name="description" label="Description" rules={[{required:true}]}>
              <Input />
            </Form.Item>
          </div>

          <Divider>Lines</Divider>
          <Form.List name="lines">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name }) => (
                  <div key={key} style={{ display:'grid', gridTemplateColumns:'2fr 1fr 1fr auto', gap:8, marginBottom:8 }}>
                    <Form.Item name={[name,'account_id']} rules={[{required:true}]} style={{ marginBottom:0 }}>
                      <Select placeholder="Account" showSearch
                        filterOption={(input, opt) => opt.label.toLowerCase().includes(input.toLowerCase())}
                        options={accounts.map(a => ({ value:a.id, label:`${a.code} — ${a.name}` }))} />
                    </Form.Item>
                    <Form.Item name={[name,'debit']} style={{ marginBottom:0 }}>
                      <InputNumber min={0} precision={3} placeholder="Debit" style={{ width:'100%' }} />
                    </Form.Item>
                    <Form.Item name={[name,'credit']} style={{ marginBottom:0 }}>
                      <InputNumber min={0} precision={3} placeholder="Credit" style={{ width:'100%' }} />
                    </Form.Item>
                    {fields.length > 2 && (
                      <Button danger icon={<MinusCircleOutlined />} onClick={() => remove(name)} style={{ marginTop:0 }} />
                    )}
                  </div>
                ))}
                <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({ account_id:null, debit:0, credit:0 })} block>
                  Add Line
                </Button>
              </>
            )}
          </Form.List>

          <div style={{ display:'flex', justifyContent:'flex-end', gap:24, marginTop:12, fontSize:14 }}>
            <span>Total Debit: <strong>{totalDebit.toFixed(3)} KD</strong></span>
            <span>Total Credit: <strong>{totalCredit.toFixed(3)} KD</strong></span>
            {!balanced && <span style={{ color:'red' }}>⚠ Not balanced</span>}
            {balanced && lines.length >= 2 && <span style={{ color:'green' }}>✓ Balanced</span>}
          </div>
        </Form>
      </Modal>
    </div>
  );
}
