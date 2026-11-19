import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, Tag, Space, message, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '../../api/axios';

const TYPE_COLOR = { asset:'blue', liability:'red', equity:'purple', revenue:'green', expense:'orange' };
const SUB_TYPES = {
  asset:     ['current_asset','fixed_asset','other_asset'],
  liability: ['current_liability','long_term_liability'],
  equity:    ['equity'],
  revenue:   ['operating_revenue','other_revenue'],
  expense:   ['cost_of_goods','operating_expense','other_expense'],
};

export default function ChartOfAccounts() {
  const [data, setData]     = useState([]);
  const [loading, setLoading] = useState(false);
  const [modal, setModal]   = useState(false);
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();
  const [accountType, setAccountType] = useState('asset');

  const load = () => {
    setLoading(true);
    api.get('/admin/finance/accounts').then(r => setData(r.data.data)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditing(null); form.resetFields(); setAccountType('asset'); setModal(true); };
  const openEdit = (row) => {
    setEditing(row); setAccountType(row.type);
    form.setFieldsValue(row); setModal(true);
  };

  const save = async (values) => {
    try {
      if (editing) await api.put(`/admin/finance/accounts/${editing.id}`, values);
      else         await api.post('/admin/finance/accounts', values);
      message.success('Saved'); setModal(false); load();
    } catch (e) { message.error(e.response?.data?.message || 'Error'); }
  };

  const del = async (id) => {
    await api.delete(`/admin/finance/accounts/${id}`);
    message.success('Deleted'); load();
  };

  const grouped = ['asset','liability','equity','revenue','expense'].map(type => ({
    type, accounts: data.filter(a => a.type === type),
    total: data.filter(a => a.type === type).reduce((s,a) => s + parseFloat(a.balance||0), 0),
  }));

  const cols = [
    { title: 'Code', dataIndex: 'code', width: 90, render: v => <strong>{v}</strong> },
    { title: 'Account Name', dataIndex: 'name' },
    { title: 'Sub Type', dataIndex: 'sub_type', render: v => v?.replace(/_/g,' ') },
    { title: 'Balance (KD)', dataIndex: 'balance', align: 'right',
      render: v => <strong>{parseFloat(v||0).toFixed(3)}</strong> },
    { title: 'Status', dataIndex: 'is_active', render: v => <Tag color={v?'green':'default'}>{v?'Active':'Inactive'}</Tag> },
    { title: '', render: (_, r) => (
      <Space>
        <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} />
        <Popconfirm title="Delete this account?" onConfirm={() => del(r.id)}>
          <Button size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      </Space>
    )},
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:16 }}>
        <h2 style={{ fontWeight:800 }}>Chart of Accounts</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>Add Account</Button>
      </div>

      {grouped.map(g => (
        <div key={g.type} style={{ marginBottom: 24 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
            <Tag color={TYPE_COLOR[g.type]} style={{ fontSize:13, padding:'2px 10px' }}>
              {g.type.toUpperCase()}
            </Tag>
            <span style={{ color:'#888', fontSize:12 }}>{g.accounts.length} accounts</span>
            <span style={{ marginLeft:'auto', fontWeight:700, color:'#333' }}>
              Total: {g.total.toFixed(3)} KD
            </span>
          </div>
          <Table
            dataSource={g.accounts}
            columns={cols}
            rowKey="id"
            size="small"
            loading={loading}
            pagination={false}
            style={{ background:'#fff', borderRadius:8 }}
          />
        </div>
      ))}

      <Modal
        title={editing ? 'Edit Account' : 'New Account'}
        open={modal}
        onCancel={() => setModal(false)}
        onOk={() => form.submit()}
        okText="Save"
        width={480}
      >
        <Form form={form} layout="vertical" onFinish={save}>
          <Form.Item name="code" label="Account Code" rules={[{ required: true }]}>
            <Input placeholder="e.g. 1100" />
          </Form.Item>
          <Form.Item name="name" label="Account Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="type" label="Type" rules={[{ required: true }]}>
            <Select onChange={v => { setAccountType(v); form.setFieldValue('sub_type', undefined); }}
              options={['asset','liability','equity','revenue','expense'].map(x=>({value:x,label:x.charAt(0).toUpperCase()+x.slice(1)}))} />
          </Form.Item>
          <Form.Item name="sub_type" label="Sub Type">
            <Select options={(SUB_TYPES[accountType]||[]).map(x=>({value:x,label:x.replace(/_/g,' ')}))} />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="is_active" label="Status" initialValue={true}>
            <Select options={[{value:true,label:'Active'},{value:false,label:'Inactive'}]} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
