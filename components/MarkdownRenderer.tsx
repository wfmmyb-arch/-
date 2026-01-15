
import React from 'react';

interface MarkdownRendererProps {
  content: string;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const processContent = (text: string) => {
    // 基础排版替换
    let processed = text
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      .replace(/^## (.*$)/gim, '<h2><span>$1</span></h2>')
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-black">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="italic text-gray-700">$1</em>')
      .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" class="text-blue-800 border-b border-blue-200 hover:border-blue-800" target="_blank">$1</a>')
      .replace(/\n\n/g, '<p></p>');

    const lines = processed.split('\n');
    let inList = false;
    
    const finalLines = lines.map(line => {
      const trimmed = line.trim();
      
      // 列表处理：确保项目符号对齐
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        const itemContent = trimmed.substring(2);
        if (!inList) {
          inList = true;
          return `<ul class="list-disc ml-6 space-y-2 mb-6"><li>${itemContent}</li>`;
        }
        return `<li>${itemContent}</li>`;
      } else {
        if (inList) {
          inList = false;
          return `</ul>${line}`;
        }
      }

      // 财务数据表格行处理
      if (line.includes('|') && !line.includes('---')) {
        const columns = line.split('|').filter(c => c.trim() !== '');
        if (columns.length > 1) {
          return `<tr>${columns.map(c => `<td>${c.trim()}</td>`).join('')}</tr>`;
        }
      }
      
      return line;
    });

    let html = finalLines.join('\n');
    
    // 表格结构化封装，确保数据展示的严谨性
    html = html.replace(/(<tr>.*?<\/tr>)+/gs, (match) => {
      const rows = match.split('<tr>').filter(r => r.trim() !== '');
      if (rows.length === 0) return '';
      
      const headerRow = rows[0].replace(/<td>/g, '<th>').replace(/<\/td>/g, '<\/th>');
      const bodyRows = rows.slice(1).map(r => `<tr>${r}`).join('');
      
      return `
        <div class="overflow-x-auto my-10 print:my-6">
          <table class="w-full text-sm leading-normal">
            <thead><tr>${headerRow}</thead>
            <tbody>${bodyRows}</tbody>
          </table>
        </div>
      `;
    });

    return html;
  };

  return (
    <div 
      className="report-content"
      dangerouslySetInnerHTML={{ __html: processContent(content) }}
    />
  );
};

export default MarkdownRenderer;
