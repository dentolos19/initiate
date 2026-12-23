import ReactECharts from "echarts-for-react";

import type { DashboardChartData } from "#/lib/backend/connectors/dashboard";
import { useTheme } from "#/lib/providers/theme";
import { formatAmount } from "#/lib/utils";

// The chart draws on a canvas, which can't read the CSS tokens. These are chart-1, chart-3, border, and muted-foreground.
const palettes = {
  dark: { border: "#ffffff1a", series: ["#60a5fa", "#2563eb"], text: "#a1a1aa" },
  light: { border: "#e4e4e7", series: ["#3b82f6", "#1d4ed8"], text: "#71717a" },
};

const formatDay = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" });

export default function RevenueChart({ data }: { data: DashboardChartData }) {
  const { resolvedTheme } = useTheme();
  const palette = palettes[resolvedTheme === "dark" ? "dark" : "light"];
  const label = { color: palette.text, fontFamily: "inherit", fontSize: 12 };
  const summary = data.series
    .flatMap(({ amounts, currency }) =>
      amounts.flatMap((amount, index) =>
        amount ? [`${formatDay(data.dates[index])}: ${formatAmount(amount, currency)}`] : [],
      ),
    )
    .join(", ");

  return (
    <div aria-label={`Revenue by day. ${summary}`} className={"h-64"} role={"img"}>
      <ReactECharts
        option={{
          animation: false,
          color: palette.series,
          grid: { bottom: 28, left: 64, right: 0, top: data.series.length > 1 ? 32 : 8 },
          legend: { icon: "rect", left: 0, show: data.series.length > 1, textStyle: label, top: 0 },
          series: data.series.map(({ amounts, currency }) => ({
            barMaxWidth: 28,
            data: amounts.map((amount) => amount / 100),
            itemStyle: { borderRadius: [3, 3, 0, 0] },
            name: currency.toUpperCase(),
            tooltip: { valueFormatter: (value: number) => formatAmount(Math.round(value * 100), currency) },
            type: "bar",
          })),
          tooltip: { trigger: "axis" },
          xAxis: {
            axisLabel: { ...label, hideOverlap: true },
            axisLine: { lineStyle: { color: palette.border } },
            axisTick: { show: false },
            data: data.dates.map(formatDay),
            type: "category",
          },
          yAxis: {
            axisLabel: label,
            splitLine: { lineStyle: { color: palette.border } },
            splitNumber: 4,
            type: "value",
          },
        }}
        style={{ height: "100%", width: "100%" }}
      />
    </div>
  );
}
