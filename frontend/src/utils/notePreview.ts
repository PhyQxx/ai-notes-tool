/** 将笔记内容转换为简短纯文本预览，避免在列表展示 HTML 标记。 */
export function notePreview(content: string | undefined, maxLength = 100): string {
  const template = document.createElement('template');
  template.innerHTML = content || '';
  const text = (template.content.textContent || '')
    .replace(/^[#>*+-]+\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > maxLength ? text.slice(0, maxLength) + '…' : text;
}
