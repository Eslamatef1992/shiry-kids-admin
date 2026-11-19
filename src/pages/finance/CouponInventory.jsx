import React, { useEffect, useState } from 'react';
import { Table, Button, Tag, Input, Statistic } from 'antd';
import { ReloadOutlined, SearchOutlined, WarningOutlined } from '@ant-design/icons';
import api from '../../api/axios';

export default function CouponInventory() {
  const [data, setData]       = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch]   = useState('');

  const load = () => {
    setLoading(true);
    api.get('/admin/finance/inventory').then(r => { setData(r.data.data); setSummary(r.data.summary); })
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const filtered = search ? data.filter(r => r.title.toLowerCase().includes(search.toLowerCase())) : data;

  const cols = [
    { title: 'Coupon', dataIndex: 'title', render: (v, r) => (
      <span>
        {v}
        {r.out_of_stock && <Tag color="red"   style={{ marginLeft:6, fontSize:10 }}>Out of Stock</Tag>}
        {r.low_stock && !r.out_of_stock && <Tag color="orange" style={{ marginLeft:6, fontSize:10 }}>Low Stock</Tag>}
      </span>
    )},
    { title: 'Price (KD)', dataIndex: 'price', align:'right',
      render: v => parseFloat(v||0).toFixed(3) },
    { title: 'Available', dataIndex: 'unassigned', align:'center',
      render: (v, r) => <Tag color={r.out_of_stock?'red':r.low_stock?'orange':'green'}>{v}</Tag> },
    { title: 'Assigned', dataIndex: 'assigned', align:'center',
      render: v => <Tag color="blue">{v}</Tag> },
    { title: 'Used', dataIndex: 'used', align:'center',
      render: v => <Tag color="default">{v}</Tag> },
    { title: 'Total Units', dataIndex: 'total', align:'center',
      render: v => <strong>{v}</strong> },
    { title: 'Stock Value (KD)', dataIndex: 'stock_value', align:'right',
      render: v => <span style={{ color:'#237804', fontWeight:600 }}>{parseFloat(v||0).toFixed(3)}</span> },
    { title: 'Sold Value (KD)', dataIndex: 'sold_value', align:'right',
      render: v => <span style={{ color:'#1d39c4', fontWeight:600 }}>{parseFloat(v||0).toFixed(3)}</span> },
    { title: 'Sold %', render: (_, r) => {
      const pct = r.total > 0 ? Math.round(((r.assigned + r.used) / r.total) * 100) : 0;
      return (
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          <div style={{ flex:1, background:'#f0f0f0', borderRadius:4, height:8 }}>
            <div style={{ width:`${pct}%`, background: pct > 80?'#ff4d4f':pct>50?'#fa8c16':'#52c41a', height:8, borderRadius:4 }} />
          </div>
          <span style={{ fontSize:12 }}>{pct}%</span>
        </div>
      );
    }},
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
        <h2 style={{ fontWeight:800 }}>Coupon Inventory</h2>
        <div style={{ display:'flex', gap:8 }}>
          <Input.Search
            placeholder="Search coupon…"
            allowClear
            style={{ width:200 }}
            prefix={<SearchOutlined />}
            onSearch={v => setSearch(v)}
            onChange={e => !e.target.value && setSearch('')}
          />
          <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
        </div>
      </div>

      {summary && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:12, marginBottom:20 }}>
          {[
            { title:'Total Coupons',   value:summary.total_coupons,  color:'#1d39c4' },
            { title:'Total Units',     value:summary.total_units,    color:'#333' },
            { title:'Available',       value:summary.available,      color:'#237804' },
            { title:'Sold',            value:summary.sold,           color:'#d46b08' },
            { title:'Stock Value (KD)',value:`${summary.stock_value} KD`, color:'#237804' },
            { title:'Sold Value (KD)', value:`${summary.sold_value} KD`,  color:'#1d39c4' },
          ].map(s => (
            <div key={s.title} style={{ background:'#fafafa', border:'1px solid #f0f0f0', borderRadius:10, padding:'12px 16px' }}>
              <div style={{ fontSize:11, color:'#888', marginBottom:4 }}>{s.title}</div>
              <div style={{ fontSize:18, fontWeight:800, color:s.color }}>{s.value}</div>
            </div>
          ))}
        </div>
      )}

      {summary?.low_stock_count > 0 && (
        <div style={{ background:'#fff7e6', border:'1px solid #ffd591', borderRadius:8, padding:'10px 16px', marginBottom:16, display:'flex', alignItems:'center', gap:8 }}>
          <WarningOutlined style={{ color:'#fa8c16' }} />
          <span><strong>{summary.low_stock_count}</strong> coupon(s) are low on stock or out of stock.</span>
        </div>
      )}

      <Table
        dataSource={filtered}
        columns={cols}
        rowKey="id"
        loading={loading}
        size="small"
        rowClassName={r => r.out_of_stock ? 'ant-table-row-danger' : r.low_stock ? 'ant-table-row-warning' : ''}
        pagination={{ pageSize: 50 }}
      />
    </div>
  );
}
