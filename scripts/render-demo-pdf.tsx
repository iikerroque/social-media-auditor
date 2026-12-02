// Genera el PDF del informe demo en Node (útil para comprobar el diseño del informe).
// Uso: npx tsx scripts/render-demo-pdf.tsx salida.pdf
import { renderToFile } from "@react-pdf/renderer";
import { ReportDocument, registerFonts } from "../src/components/report/report-pdf";
import { buildDemoDataset } from "../src/lib/data/demo";
registerFonts(process.cwd() + "/public/fonts");
const r = buildDemoDataset().reports[0];
renderToFile(<ReportDocument report={r} />, process.argv[2]).then(() => console.log("ok")).catch((e) => { console.error("FAIL", e.message); process.exit(1); });
