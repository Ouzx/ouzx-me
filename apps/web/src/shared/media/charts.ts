import { onPage } from "@/shared/router/page.ts";

const start = async (charts: HTMLElement) => {
  const { enhanceCharts } = await import("./chart.ts");
  enhanceCharts(charts);
};

/** Charts answer to pointing on the pages that have one; the others never load the code. */
onPage(() => {
  const body = document
    .querySelector("figure.chart")
    ?.closest<HTMLElement>(".prose-orkide");
  if (body) {
    void start(body);
  }
});
