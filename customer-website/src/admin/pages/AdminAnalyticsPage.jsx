import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RefreshCw } from 'lucide-react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import { useTheme } from '../../hooks/useTheme';
import { fetchAdminAnalytics } from '../../services/adminService';
import { formatCurrency } from '../../utils/format';

const RANGE_OPTIONS = [
  { label: 'Last 3 months', value: 3 },
  { label: 'Last 6 months', value: 6 },
  { label: 'Last 12 months', value: 12 },
];

function buildChartTheme(isLight) {
  return {
    gridStroke: isLight ? '#e5dfd3' : '#2b2b33',
    axisStroke: isLight ? '#5a5666' : '#9ca3af',
    gold: isLight ? '#9c7120' : '#d6b46a',
    green: isLight ? '#059669' : '#34d399',
    blue: isLight ? '#0284c7' : '#38bdf8',
    blush: isLight ? '#9d4e6b' : '#f4c7c3',
    red: isLight ? '#dc2626' : '#f87171',
    tooltipStyle: {
      backgroundColor: isLight ? '#ffffff' : '#17171a',
      border: isLight ? '1px solid #e5dfd3' : '1px solid #2e2e36',
      borderRadius: '12px',
      fontSize: '12px',
      color: isLight ? '#14131a' : '#fff',
    },
  };
}

function ChartCard({ title, subtitle, children, empty, emptyText }) {
  return (
    <section className="rounded-3xl border border-charcoal-border bg-charcoal/80 p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="font-display text-xl font-semibold text-white">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted-text">{subtitle}</p>}
      </div>
      {empty ? (
        <div className="flex h-[260px] items-center justify-center rounded-2xl border border-dashed border-charcoal-border bg-deep-black/30 text-xs text-muted-text">
          {emptyText || 'No MongoDB data recorded for this period yet.'}
        </div>
      ) : (
        <div className="h-[270px] w-full">{children}</div>
      )}
    </section>
  );
}

export function AdminAnalyticsPage() {
  const { tr } = useLanguage();

  usePageMeta({
    title: tr('Revenue & Analytics | Admin Console', 'उत्पन्न आणि विश्लेषण | अ‍ॅडमिन कन्सोल'),
    description: tr(
      'Real-time Recharts visualizations powered by MongoDB bookings, paid revenue, and customer growth.',
      'डेटाबेस बुकिंग्ज, भरलेले उत्पन्न आणि ग्राहक वाढीचे रिअल-टाइम तक्ते.'
    ),
  });

  const { isLight } = useTheme();
  const chart = buildChartTheme(isLight);
  const statusColors = {
    Pending: chart.gold,
    Confirmed: chart.green,
    Completed: chart.blue,
    Cancelled: chart.blush,
    Rejected: chart.red,
  };

  const [months, setMonths] = useState(6);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetchAdminAnalytics(months);
      setAnalytics(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load revenue analytics.');
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
  }, [load]);

  const timeline = analytics?.monthlyTimeline || [];
  const packagePopularity = analytics?.packagePopularity || [];
  const statusDistribution = (analytics?.statusDistribution || []).filter(
    (entry) => entry.count > 0
  );
  const summary = analytics?.summary || {};

  const hasBookingsInTimeline = timeline.some((t) => t.totalBookings > 0);
  const hasPaidInTimeline = timeline.some((t) => t.paidRevenue > 0);
  const hasCustomersInTimeline = timeline.some(
    (t) => t.newCustomers > 0 || t.cumulativeCustomers > 0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
            {tr('Live MongoDB Analytics', 'थेट डेटाबेस विश्लेषण')}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-white">
            {tr('Revenue & Growth Analytics', 'उत्पन्न आणि वाढ विश्लेषण')}
          </h1>
          <p className="mt-1 text-sm text-muted-text">
            {tr(
              'Revenue strictly counts genuinely Paid bookings only — never Pending or unpaid Confirmed reservations.',
              'उत्पन्न केवळ पूर्ण पेमेंट (Paid) झालेल्या बुकिंग्जमधून मोजले जाते.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-charcoal-border bg-charcoal p-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setMonths(opt.value)}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  months === opt.value
                    ? 'bg-champagne text-deep-black'
                    : 'text-muted-text hover:text-white'
                }`}
              >
                {tr(`Last ${opt.value} months`, `मागील ${opt.value} महिने`)}
              </button>
            ))}
          </div>
          <Button onClick={load} variant="secondary" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {tr('Refresh', 'रिफ्रेश करा')}
          </Button>
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-champagne/40 bg-champagne/10 p-4">
          <p className="text-[10px] uppercase tracking-[0.16em] text-muted-text">
            {tr('Total Paid Revenue', 'एकूण भरलेले उत्पन्न')}
          </p>
          <p className="mt-2 font-display text-2xl font-semibold text-champagne">
            {loading ? '—' : formatCurrency(summary.totalPaidRevenue ?? 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-charcoal-border bg-charcoal/80 p-4">
          <p className="text-[10px] uppercase tracking-[0.16em] text-muted-text">
            {tr('Paid Bookings', 'पेमेंट झालेली बुकिंग्ज')}
          </p>
          <p className="mt-2 font-display text-2xl font-semibold text-white">
            {loading ? '—' : summary.paidBookings ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-charcoal-border bg-charcoal/80 p-4">
          <p className="text-[10px] uppercase tracking-[0.16em] text-muted-text">
            {tr('All-Time Bookings', 'एकूण बुकिंग्ज')}
          </p>
          <p className="mt-2 font-display text-2xl font-semibold text-white">
            {loading ? '—' : summary.totalBookings ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-charcoal-border bg-charcoal/80 p-4">
          <p className="text-[10px] uppercase tracking-[0.16em] text-muted-text">
            {tr('Total Customers', 'एकूण ग्राहक')}
          </p>
          <p className="mt-2 font-display text-2xl font-semibold text-white">
            {loading ? '—' : summary.totalCustomers ?? 0}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-3xl bg-charcoal/60" />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* 1. Monthly Bookings */}
          <ChartCard
            title={tr('Monthly Bookings', 'मासिक बुकिंग्ज')}
            subtitle={tr(
              'Total booking requests vs confirmed/completed bookings',
              'एकूण विनंत्या विरुद्ध निश्चित / पूर्ण बुकिंग्ज'
            )}
            empty={!hasBookingsInTimeline}
          >
            <ResponsiveContainer width="100%" height={270} minWidth={0}>
              <BarChart data={timeline}>
                <CartesianGrid stroke={chart.gridStroke} strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke={chart.axisStroke} fontSize={11} />
                <YAxis allowDecimals={false} stroke={chart.axisStroke} fontSize={11} />
                <Tooltip contentStyle={chart.tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="totalBookings"
                  name="Total Bookings"
                  fill={chart.gold}
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="confirmedBookings"
                  name="Confirmed / Completed"
                  fill={chart.green}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* 2. Monthly Paid Revenue */}
          <ChartCard
            title={tr('Monthly Paid Revenue (₹)', 'मासिक भरलेले उत्पन्न (₹)')}
            subtitle={tr(
              'Calculated strictly from bookings with Payment Status = Paid',
              'केवळ पूर्ण पेमेंट झालेल्या बुकिंग्जवरून मोजलेले'
            )}
            empty={!hasPaidInTimeline}
            emptyText={tr(
              'No paid bookings recorded in this period yet.',
              'या कालावधीत अद्याप पेमेंट नोंदवलेले नाही.'
            )}
          >
            <ResponsiveContainer width="100%" height={270} minWidth={0}>
              <AreaChart data={timeline}>
                <defs>
                  <linearGradient id="paidRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chart.gold} stopOpacity={0.5} />
                    <stop offset="95%" stopColor={chart.gold} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={chart.gridStroke} strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke={chart.axisStroke} fontSize={11} />
                <YAxis stroke={chart.axisStroke} fontSize={11} />
                <Tooltip
                  contentStyle={chart.tooltipStyle}
                  formatter={(value) => [formatCurrency(value), 'Paid Revenue']}
                />
                <Area
                  type="monotone"
                  dataKey="paidRevenue"
                  name="Paid Revenue"
                  stroke={chart.gold}
                  strokeWidth={2}
                  fill="url(#paidRevGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* 3. Package Popularity */}
          <ChartCard
            title={tr('Package Popularity', 'पॅकेज लोकप्रियता')}
            subtitle={tr(
              'Total bookings & paid revenue by celebration package',
              'प्रत्येक पॅकेजनुसार एकूण बुकिंग्ज आणि उत्पन्न'
            )}
            empty={packagePopularity.length === 0}
          >
            <ResponsiveContainer width="100%" height={270} minWidth={0}>
              <BarChart data={packagePopularity}>
                <CartesianGrid stroke={chart.gridStroke} strokeDasharray="3 3" />
                <XAxis dataKey="packageName" stroke={chart.axisStroke} fontSize={11} />
                <YAxis allowDecimals={false} stroke={chart.axisStroke} fontSize={11} />
                <Tooltip contentStyle={chart.tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="bookings"
                  name="Bookings"
                  fill={chart.gold}
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="confirmedBookings"
                  name="Confirmed"
                  fill={chart.blue}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* 4. Booking Status Distribution */}
          <ChartCard
            title={tr('Booking Status Distribution', 'बुकिंग स्थिती वर्गीकरण')}
            subtitle={tr(
              'Breakdown across Pending, Confirmed, Completed, Cancelled, and Rejected',
              'प्रलंबित, निश्चित, पूर्ण, रद्द आणि नाकारलेल्या बुकिंग्जची संख्या'
            )}
            empty={statusDistribution.length === 0}
          >
            <ResponsiveContainer width="100%" height={270} minWidth={0}>
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  {statusDistribution.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={statusColors[entry.status] || chart.axisStroke}
                    />
                  ))}
                </Pie>
                <Tooltip contentStyle={chart.tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* 5. Customer Growth */}
          <div className="lg:col-span-2">
            <ChartCard
              title={tr('Customer Growth', 'ग्राहक वाढ')}
              subtitle={tr(
                'New registrations per month and cumulative customer base',
                'दर महिन्याचे नवीन ग्राहक आणि एकूण ग्राहक संख्या'
              )}
              empty={!hasCustomersInTimeline}
            >
              <ResponsiveContainer width="100%" height={270} minWidth={0}>
                <LineChart data={timeline}>
                  <CartesianGrid stroke={chart.gridStroke} strokeDasharray="3 3" />
                  <XAxis dataKey="label" stroke={chart.axisStroke} fontSize={11} />
                  <YAxis allowDecimals={false} stroke={chart.axisStroke} fontSize={11} />
                  <Tooltip contentStyle={chart.tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="cumulativeCustomers"
                    name="Total Customers"
                    stroke={chart.gold}
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="newCustomers"
                    name="New Customers"
                    stroke={chart.blush}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminAnalyticsPage;
