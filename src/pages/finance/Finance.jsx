import React, { useState } from 'react';
import { Tabs } from 'antd';
import { BankOutlined, FileTextOutlined, BarChartOutlined, ApartmentOutlined, AppstoreOutlined, UnorderedListOutlined } from '@ant-design/icons';
import ChartOfAccounts    from './ChartOfAccounts';
import JournalEntries     from './JournalEntries';
import PnL                from './PnL';
import BalanceSheet       from './BalanceSheet';
import CouponInventory    from './CouponInventory';
import UnregisteredSales  from './UnregisteredSales';

const TABS = [
  { key: 'accounts',     label: 'Chart of Accounts',    icon: <ApartmentOutlined />,   component: <ChartOfAccounts /> },
  { key: 'journal',      label: 'Journal Entries',      icon: <FileTextOutlined />,    component: <JournalEntries /> },
  { key: 'pl',           label: 'P&L Statement',        icon: <BarChartOutlined />,    component: <PnL /> },
  { key: 'balance',      label: 'Balance Sheet',        icon: <BankOutlined />,        component: <BalanceSheet /> },
  { key: 'inventory',    label: 'Coupon Inventory',     icon: <AppstoreOutlined />,    component: <CouponInventory /> },
  { key: 'unregistered', label: 'Unregistered Sales',   icon: <UnorderedListOutlined />, component: <UnregisteredSales /> },
];

export default function Finance() {
  const [activeTab, setActiveTab] = useState('accounts');

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ fontWeight: 800, fontSize: 24, marginBottom: 4 }}>Finance</h1>
        <span style={{ color: '#888', fontSize: 13 }}>
          Chart of Accounts · Journal Entries · P&L · Balance Sheet · Inventory · Unregistered Sales
        </span>
      </div>

      <div style={{ background: '#fff', borderRadius: 12, padding: '0 24px 24px' }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          size="large"
          items={TABS.map(t => ({
            key:      t.key,
            label:    <span>{t.icon} {t.label}</span>,
            children: <div style={{ paddingTop: 16 }}>{t.component}</div>,
          }))}
        />
      </div>
    </div>
  );
}
