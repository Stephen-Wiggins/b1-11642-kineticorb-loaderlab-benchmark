import { LocaleProvider } from "./Locale";
import { createRoot } from "react-dom/client";
import { Gallery } from "./LoaderGallery";
import "./styles.css";
createRoot(document.getElementById("root")!).render(
  <LocaleProvider>
    <Gallery />
  </LocaleProvider>,
);
