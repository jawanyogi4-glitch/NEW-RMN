export const appendStyleToHead = (html: string, style: string) => {
  // Find the position of the closing </head> tag
  const headEndIndex = html.indexOf('</head>');

  if (headEndIndex !== -1) {
    // Insert the <style> tag before the </head> tag
    const modifiedHtml = `${html.slice(0, headEndIndex)}\n<style>${style}</style>\n${html.slice(headEndIndex)}`;
    return modifiedHtml;
  } else {
    // If </head> tag not found, simply append the <style> tag to the end
    return `${html}\n<style>${style}</style>\n`;
  }
};

export const getStyleAndHTML = (htmlContent = '') => {
  let html = htmlContent;
  let css = '';
  const styleRegex = /<style[^>]*>([\s\S]*?)<\/style>/i;
  const match = htmlContent.match(styleRegex);

  if (match) {
    css = match[1]; // CSS inside <style> tag
    html = htmlContent.replace(styleRegex, ''); // Remove the style block from HTML
  }

  return { html, css };
};
