import React, { useEffect, useState } from 'react';
import { Button, Spin, Table, Tag, Divider } from 'antd';
import { ReloadOutlined, CheckCircleOutlined, WarningOutlined } from '@ant-design/icons';
import api from '../../api/axios';

export default function BalanceSheet() {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(false);

  const load = () => {
    setLoading(true);
    api.get('/admin/finance/balance-sheet').then(r => setData(r.data.data)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const accountCols = [
    { title: 'Code', dataIndex: 'code', width: 90, render: v => <strong>{v}</strong> },
    { title: 'Account', dataIndex: 'name' },
    { title: 'Sub Type', dataIndex: 'sub_type', render: v => v?.replace(/_/g,' ') || '—' },
    { title: 'Balance (KD)', dataIndex: 'balance', align: 'right',
      render: v => <strong>{parseFloat(v||0).toFixed(3)}</strong> },
  ];

  const Section = ({ title, accounts, total, color }) => (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8 }}>
        <span style={{ fontWeight:700, fontSize:15, color }}>{title}</span>
        <span style={{ fontWeight:800, color }}>{parseFloat(total||0).toFixed(3)} KD</span>
      </div>
      <Table
        dataSource={accounts}
        columns={accountCols}
        rowKey="id"
        pagination={false}
        size="small"
        style={{ background:'#fff', borderRadius:8 }}
      />
    </div>
  );

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
        <h2 style={{ fontWeight:800 }}>Balance Sheet</h2>
        <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
      </div>

      <Spin spinning={loading}>
        {data && (
          <>
            <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:16 }}>
              {data.balanced
                ? <Tag color="green" icon={<CheckCircleOutlined />} style={{ fontSize:13 }}>Balanced ✓</Tag>
                : <Tag color="red" icon={<WarningOutlined />} style={{ fontSize:13 }}>Not Balanced — please check entries</Tag>}
            </div>

            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:24 }}>
              {/* Left: Assets */}
              <div>
                <Section title="Assets" accounts={data.assets.accounts} total={data.assets.total} color="#237804" />
              </div>

              {/* Right: Liabilities + Equity */}
              <div>
                <Section title="Liabilities" accounts={data.liabilities.accounts} total={data.liabilities.total} color="#cf1322" />
                <Section title="Equity" accounts={data.equity.accounts} total={data.equity.total} color="#1d39c4" />

                <div style={{ background:'#f0f5ff', borderRadius:10, padding:14 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                    <span>Owner Equity</span>
                    <strong>{parseFloat(data.equity.total||0).toFixed(3)} KD</strong>
                  </div>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:10 }}>
                    <span>Retained Earnings (Net P&L)</span>
                    <strong style={{ color: data.equity.retained_earnings >= 0 ? '#237804' : '#cf1322' }}>
                      {parseFloat(data.equity.retained_earnings||0).toFixed(3)} KD
                    </strong>
                  </div>
                  <Divider style={{ margin:'8px 0' }} />
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:15 }}>
                    <strong>Total Equity</strong>
                    <strong style={{ color:'#1d39c4' }}>{parseFloat(data.total_equity||0).toFixed(3)} KD</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer totals */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:24, marginTop:8 }}>
              <div style={{ background:'#f6ffed', borderRadius:10, padding:14, textAlign:'center' }}>
                <div style={{ fontSize:12, color:'#52c41a' }}>Total Assets</div>
                <div style={{ fontSize:22, fontWeight:800, color:'#237804' }}>
                  {parseFloat(data.assets.total||0).toFixed(3)} KD
                </div>
              </div>
              <div style={{ background:'#f0f5ff', borderRadius:10, padding:14, textAlign:'center' }}>
                <div style={{ fontSize:12, color:'#2f54eb' }}>Total Liabilities + Equity</div>
                <div style={{ fontSize:22, fontWeight:800, color:'#1d39c4' }}>
                  {(parseFloat(data.liabilities.total||0) + parseFloat(data.total_equity||0)).toFixed(3)} KD
                </div>
              </div>
            </div>
          </>
        )}
      </Spin>
    </div>
  );
}
