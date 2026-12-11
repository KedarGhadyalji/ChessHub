// ============================================================
// TextBlock.jsx
// Renders the HTML content of a TEXT lesson block.
// Uses dangerouslySetInnerHTML — content is admin-authored
// and never user-submitted, so XSS risk is acceptable.
// ============================================================

export default function TextBlock({ content }) {
  if (!content?.html) return null;
  return (
    <div
      className="lesson-prose"
      dangerouslySetInnerHTML={{ __html: content.html }}
    />
  );
}
