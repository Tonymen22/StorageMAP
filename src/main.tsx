import { createRoot } from "react-dom/client";
import { MockStorageProvider } from "./providers/mock";
import { App } from "./ui/App";
import "./ui/style.css";
const root = createRoot(document.getElementById("root")!);
new MockStorageProvider()
  .snapshot()
  .then((snapshot) => root.render(<App snapshot={snapshot} />))
  .catch(() => root.render("Demo unavailable"));
