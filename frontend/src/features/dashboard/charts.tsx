import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  type DotItemDotProps,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  type XAxisTickContentProps,
  YAxis,
} from "recharts";
import type { Dashboard } from "../../api/types";
import { count, money, monthName, shortMoney } from "../../lib/format";
import styles from "./Dashboard.module.css";

type Months = Dashboard["months"];

const quietText = { fill: "var(--quiet-text)", fontSize: 12 };
const strongText = { fill: "var(--text)", fontSize: 12, fontWeight: 600 };

interface ChartProps {
  description: string;
  height: number;
  className: string;
  children: React.ReactNode;
}

/** The picture is hidden from screen readers, which get every figure as text instead. */
function Chart({ description, height, className, children }: ChartProps) {
  return (
    <div role="img" aria-label={description} className={className}>
      <div aria-hidden="true">
        <ResponsiveContainer width="100%" height={height}>
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function describe(title: string, months: Months, figure: (month: Months[number]) => string) {
  return `${title}. ${months.map((each) => `${monthName(each.month, "long")}: ${figure(each)}`).join(", ")}.`;
}

interface HintProps {
  active?: boolean;
  payload?: readonly { payload?: Months[number] }[];
  figure: (month: Months[number]) => string;
}

/** The exact figure for the month under the mouse. */
function Hint({ active, payload, figure }: HintProps) {
  const month = payload?.[0]?.payload;
  if (!active || !month) return null;
  return (
    <div className={styles.hint}>
      <span>{monthName(month.month, "year")}</span>
      <span className="mono">{figure(month)}</span>
    </div>
  );
}

export function RevenueChart({ months }: { months: Months }) {
  const figure = (month: Months[number]) => money(month.revenue);
  const last = months.length - 1;

  function dot({ cx = 0, cy = 0, index }: DotItemDotProps) {
    const isLast = index === last;
    return (
      <g key={index}>
        <circle
          cx={cx}
          cy={cy}
          r={isLast ? 6 : 4}
          fill={isLast ? "var(--midnight)" : "var(--panel)"}
          stroke="var(--sea-green)"
          strokeWidth={2.5}
        />
        {isLast && (
          <text x={cx + 8} y={cy - 13} textAnchor="end" className="mono" {...strongText} fontSize={13}>
            {figure(months[last])}
          </text>
        )}
      </g>
    );
  }

  function monthLabel({ x, y, width, index, payload }: XAxisTickContentProps) {
    // On a narrow chart, "Jan" and "Feb" would run into each other
    const length = Number(width) < 400 ? "narrow" : "short";
    return (
      <text key={index} x={x} y={y} dy={6} textAnchor="middle" {...(index === last ? strongText : quietText)}>
        {monthName(payload.value, length)}
      </text>
    );
  }

  return (
    <Chart height={247} className={styles.revenue} description={describe("Revenue won by month", months, figure)}>
      <AreaChart data={months} margin={{ top: 24, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis
          dataKey="month"
          interval={0}
          axisLine={false}
          tickLine={false}
          tickMargin={10}
          padding={{ left: 22, right: 28 }}
          tick={monthLabel}
        />
        <YAxis
          width={47}
          axisLine={false}
          tickLine={false}
          tickCount={5}
          domain={[0, months.some(({ revenue }) => revenue > 0) ? "auto" : 1000]}
          tickFormatter={shortMoney}
          tick={{ ...quietText, fontSize: 11.5, fontFamily: "var(--mono)" }}
        />
        <Tooltip
          cursor={{ stroke: "var(--gray)" }}
          isAnimationActive={false}
          content={(props) => <Hint {...props} figure={figure} />}
        />
        <Area
          dataKey="revenue"
          type="linear"
          stroke="var(--sea-green)"
          strokeWidth={3.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="var(--sea-green)"
          fillOpacity={0.13}
          dot={dot}
          activeDot={false}
          isAnimationActive={false}
        />
      </AreaChart>
    </Chart>
  );
}

export function DealsChart({ months }: { months: Months }) {
  const figure = (month: Months[number]) => count(month.deals, "deal");
  const data = months.map((month, index) => ({
    ...month,
    fill: index === months.length - 1 ? "var(--midnight)" : "var(--marigold)",
  }));

  return (
    <Chart height={237} className={styles.deals} description={describe("Deals won by month", months, figure)}>
      <BarChart data={data} barCategoryGap="16%" margin={{ top: 38, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
        <XAxis
          dataKey="month"
          interval={0}
          axisLine={false}
          tickLine={false}
          tickMargin={10}
          tickFormatter={(month: string) => monthName(month, "narrow")}
          tick={quietText}
        />
        <YAxis hide domain={[0, (most: number) => Math.max(most, 1)]} />
        <Tooltip
          cursor={{ fill: "var(--page)" }}
          isAnimationActive={false}
          content={(props) => <Hint {...props} figure={figure} />}
        />
        <Bar dataKey="deals" maxBarSize={20} radius={5} isAnimationActive={false}>
          <LabelList dataKey="deals" position="top" className="mono" {...strongText} />
        </Bar>
      </BarChart>
    </Chart>
  );
}
