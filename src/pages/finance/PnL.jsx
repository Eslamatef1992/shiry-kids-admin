import React, { useEffect, useState } from 'react';
import { DatePicker, Button, Spin, Statistic, Divider, Table, Tag } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../../api/axios';

const { RangePicker } = DatePicker;

export default function PnL() {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(false);
  const [range, setRange]   = useState([dayjs().startOf('month'), dayjs()]);

  const load = () => {
    setLoading(true);
    api.get('/admin/finance/pl', {
      params: {
        from: range[0].format('YYYY-MM-DD'),
        to:   range[1].format('YYYY-MM-DD'),
      },
    }).then(r => setData(r.data.data)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const accountCols = [
    { title: 'Code', dataIndex: 'code', width: 90 },
    { title: 'Account', dataIndex: 'name' },
    { title: 'Balance (KD)', dataIndex: 'balance', align: 'right',
      render: v => parseFloat(v||0).toFixed(3) },
  ];

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
        <h2 style={{ fontWeight:800 }}>Profit & Loss Statement</h2>
        <div style={{ display:'flex', gap:8 }}>
          <RangePicker value={range} onChange={v => v && setRange(v)} />
          <Button type="primary" onClick={load}>Generate</Button>
        </div>
      </div>

      <Spin spinning={loading}>
        {data && (
          <>
            {/* Summary cards */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16, marginBottom:24 }}>
              <div style={{ background:'#f6ffed', border:'1px solid #b7eb8f', borderRadius:12, padding:16 }}>
                <div style={{ color:'#52c41a', fontSize:12, marginBottom:4 }}>Total Revenue</div>
                <div style={{ fontSize:24, fontWeight:800, color:'#237804' }}>
                  {parseFloat(data.revenue.total).toFixed(3)} KD
                </div>
              </div>
              <div style={{ background:'#fff7e6', border:'1px solid #ffd591', borderRadius:12, padding:16 }}>
                <div style={{ color:'#fa8c16', fontSize:12, marginBottom:4 }}>Total Expenses</div>
                <div style={{ fontSize:24, fontWeight:800, color:'#d46b08' }}>
                  {parseFloat(data.expenses.total).toFixed(3)} KD
                </div>
              </div>
              <div style={{ background: data.net_profit >= 0 ? '#f6ffed' : '#fff1f0', border:`1px solid ${data.net_profit>=0?'#b7eb8f':'#ffa39e'}`, borderRadius:12, padding:16 }}>
                <div style={{ color: data.net_profit >= 0 ? '#52c41a' : '#f5222d', fontSize:12, marginBottom:4 }}>Net Profit</div>
                <div style={{ fontSize:24, fontWeight:800, color: data.net_profit >= 0 ? '#237804' : '#cf1322' }}>
                  {parseFloat(data.net_profit).toFixed(3)} KD
                  {data.net_profit >= 0
                    ? <ArrowUpOutlined style={{ fontSize:16, marginLeft:6 }} />
                    : <ArrowDownOutlined style={{ fontSize:16, marginLeft:6 }} />}
                </div>
              </div>
              <div style={{ background:'#f0f5ff', border:'1px solid #adc6ff', borderRadius:12, padding:16 }}>
                <div style={{ color:'#2f54eb', fontSize:12, marginBottom:4 }}>Profit Margin</div>
                <div style={{ fontSize:24, fontWeight:800, color:'#1d39c4' }}>
                  {data.profit_margin}%
                </div>
              </div>
            </div>

            <Divider orientation="left">Revenue Breakdown</Divider>
            <div style={{ background:'#fafafa', borderRadius:8, padding:16, marginBottom:16 }}>
              {[
                { label: 'App Order Sales',      value: data.revenue.order_sales },
                { label: 'Guest Order Sales',     value: data.revenue.guest_order_sales },
                { label: 'Unregistered Sales',    value: data.revenue.unregistered_sales },
                { label: 'Delivery Fees Income',  value: data.revenue.delivery_income },
              ].map(row => (
                <div key={row.label} style={{ display:'flex', justifyContent:'space-between', padding:'6px 0', borderBottom:'1px solid #f0f0f0' }}>
                  <span style={{ color:'#555' }}>{row.label}</span>
                  <strong style={{ color:'#237804' }}>{parseFloat(row.value||0).toFixed(3)} KD</strong>
                </div>
              ))}
              <div style={{ display:'flex', justifyContent:'space-between', padding:'10px 0 0', fontWeight:800, fontSize:15 }}>
                <span>Total Revenue</span>
                <span style={{ color:'#237804' }}>{parseFloat(data.revenue.total).toFixed(3)} KD</span>
              </div>
            </div>

            <Divider orientation="left">Expenses from Accounts</Divider>
            <Table
              dataSource={data.expenses.accounts}
              columns={accountCols}
              rowKey="id"
              pagination={false}
              size="small"
              summary={() => (
                <Table.Summary.Row>
                  <Table.Summary.Cell colSpan={2}><strong>Total Expenses</strong></Table.Summary.Cell>
                  <Table.Summary.Cell align="right">
                    <strong style={{ color:'#d46b08' }}>{parseFloat(data.expenses.total).toFixed(3)} KD</strong>
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              )}
            />

            <div style={{ marginTop:24, padding:16, background: data.net_profit>=0?'#f6ffed':'#fff1f0', borderRadius:12, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <span style={{ fontSize:18, fontWeight:700 }}>Net Profit / (Loss)</span>
              <span style={{ fontSize:22, fontWeight:800, color: data.net_profit>=0?'#237804':'#cf1322' }}>
                {parseFloat(data.net_profit).toFixed(3)} KD
              </span>
            </div>
          </>
        )}
      </Spin>
    </div>
  );
}
