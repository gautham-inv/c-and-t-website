/**
 * Renders one or more JSON-LD structured-data objects as
 * <script type="application/ld+json"> tags. Server component — the markup is
 * baked into the static HTML at build time, so crawlers and answer engines
 * see it without executing any JavaScript.
 */

/**
 * JSON.stringify does not escape "<", so a CMS field containing the literal
 * text "</script>" would close this tag early and let everything after it
 * parse as HTML — stored XSS, authored through Sanity rather than injected
 * over HTTP. Escaping the three characters that can start a tag or an HTML
 * comment keeps the payload inside the script block; JSON parsers read the
 * \u escapes back as the original characters, so consumers see identical data.
 */
function safeJsonLd(value: object) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

export function JsonLd({ data }: { data: object | object[] }) {
  const items = Array.isArray(data) ? data : [data];
  return (
    <>
      {items.map((item, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(item) }}
        />
      ))}
    </>
  );
}
