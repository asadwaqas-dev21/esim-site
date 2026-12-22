import { markup } from "./raasta-markup";
import RaastaScripts from "./raasta-scripts";

export default function Home() {
  return (
    <>
      <div
        style={{ display: "contents" }}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: markup }}
      />
      <RaastaScripts />
    </>
  );
}
