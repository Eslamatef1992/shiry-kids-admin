import React, { useState } from 'react';
import { Modal, Table, Button, Form, Input, InputNumber, Select, DatePicker, Space, Tag, Popconfirm, message, Alert } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../../api/axios';

// Manage the options (variants) of one coupon. Each option has its own name,
// price, old price, description, terms, expiry and QR stock (QR codes are
// uploaded per option from the coupon's "QR Codes" button).
export default function CouponVariantsModal({ coupon, open, onClose, onChanged }) {
  const [editing, setEditing] = useState(null);   // variant being edited, or {} for new
  const [saving, setSaving]   = useState(false);
  const [form] = Form.useForm();

  const variants = coupon?.variants || [];

  const openForm = (v) => {
    setEditing(v || {});
    form.resetFields();
    form.setFieldsValue(v
      ? { ...v, expiry_date: v.expiry_date ? dayjs(v.expiry_date) : null }
      : { status: 'active', coupon_count: 1, sort_order: variants.length });
  };

  const save = async (vals) => {
    setSaving(true);
    try {
      const body = { ...vals, expiry_date: vals.expiry_date ? vals.expiry_date.toISOString() : null };
      if (editing?.id) await api.put(`/coupons/${coupon.id}/variants/${editing.id}`, body);
      else await api.post(`/coupons/${coupon.id}/variants`, body);
      message.success('Saved');
      setEditing(null);
      onChanged();
    } catch (e) {
      message.error(e.response?.data?.message || 'Error');
    } finally { setSaving(false); }
  };

  const remove = async (v) => {
    try {
      await api.delete(`/coupons/${coupon.id}/variants/${v.id}`);
      message.success('Deleted');
      onChanged();
    } catch (e) { message.error(e.response?.data?.message || 'Error'); }
  };

  const cols = [
    { title: 'Option', dataIndex: 'name', render: (n, r) => <div><b>{n}</b>{r.name_ar ? <div style={{ color: '#888', fontSize: 12 }}>{r.name_ar}</div> : null}</div> },
    { title: 'Price', dataIndex: 'price', render: p => `${p} KD` },
    { title: 'Old price', dataIndex: 'original_price', render: p => p ? `${p} KD` : '—' },
    { title: 'Stock', render: (_, r) => (
      <Space size={4}>
        <Tag color={r.qr_available > 0 ? 'green' : 'red'}>{r.qr_available ?? 0} left</Tag>
        <span style={{ color: '#888', fontSize: 12 }}>of {r.qr_total ?? 0} uploaded / {r.coupon_count} qty</span>
      </Space>
    )},
    { title: 'Status', dataIndex: 'status', render: s => <Tag color={s === 'active' ? 'green' : 'default'}>{s}</Tag> },
    { title: '', render: (_, r) => (
      <Space>
        <Button size="small" icon={<EditOutlined />} onClick={() => openForm(r)} />
        <Popconfirm title="Delete this option?" onConfirm={() => remove(r)}>
          <Button size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      </Space>
    )},
  ];

  return (
    <>
      <Modal
        title={`Options — ${coupon?.title || ''}`}
        open={open}
        onCancel={onClose}
        footer={null}
        width={860}
      >
        <Alert
          type="info" showIcon style={{ marginBottom: 12 }}
          message="Options let one coupon have several choices (e.g. 3 hours / all day), each with its own price, details and QR stock."
          description="After adding an option, use the coupon's QR Codes button to upload QR codes for that option. When a coupon has options, customers must pick one."
        />
        <div style={{ marginBottom: 12 }}>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openForm(null)} style={{ background: '#FF383C' }}>
            Add Option
          </Button>
        </div>
        <Table dataSource={variants} columns={cols} rowKey="id" size="small" pagination={false} />
      </Modal>

      <Modal
        title={editing?.id ? 'Edit Option' : 'New Option'}
        open={!!editing}
        onCancel={() => setEditing(null)}
        onOk={() => form.submit()}
        confirmLoading={saving}
        okText="Save"
        width={640}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={save}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Form.Item name="name" label="Option name (English)" rules={[{ required: true }]}>
              <Input placeholder="e.g. 3 Hours" />
            </Form.Item>
            <Form.Item name="name_ar" label="Option name (Arabic)">
              <Input dir="rtl" />
            </Form.Item>
            <Form.Item name="price" label="Price (KD)" rules={[{ required: true }]}>
              <InputNumber min={0} precision={3} step={0.5} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="original_price" label="Old price (KD)">
              <InputNumber min={0} precision={3} step={0.5} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="discount_percent" label="Discount %">
              <InputNumber min={0} max={100} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="coupon_count" label="Quantity (QR codes allowed)">
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="expiry_date" label="Expiry date">
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="status" label="Status">
              <Select options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive (hidden)' }]} />
            </Form.Item>
            <Form.Item name="sort_order" label="Display order">
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
          </div>
          <Form.Item name="description" label="Description (English)">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="description_ar" label="Description (Arabic)">
            <Input.TextArea rows={2} dir="rtl" />
          </Form.Item>
          <Form.Item name="terms_and_conditions" label="Terms & conditions (English)">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="terms_and_conditions_ar" label="Terms & conditions (Arabic)">
            <Input.TextArea rows={2} dir="rtl" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
