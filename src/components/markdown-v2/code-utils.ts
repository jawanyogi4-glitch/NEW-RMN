// Utility functions for code block handling
import React from 'react';

export function getCodeContent(children: React.ReactNode): string {
  return React.Children.toArray(children)
    .map(child => {
      if (typeof child === 'string') return child;
      if (React.isValidElement(child)) {
        const element = child as React.ReactElement<{ children?: React.ReactNode }>;
        if (element.props && element.props.children) {
          return typeof element.props.children === 'string'
            ? element.props.children
            : React.Children.toArray(element.props.children).join('');
        }
      }
      return String(child);
    })
    .join('');
}

export function getLanguageFromClassName(className?: string): string {
  return className?.replace('language-', '') || '';
} 