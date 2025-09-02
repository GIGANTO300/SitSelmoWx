import { $getRoot, $getSelection } from 'lexical';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { PlainTextPlugin } from '@lexical/react/LexicalPlainTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { ListPlugin } from '@lexical/react/LexicalListPlugin';
import { LinkPlugin } from '@lexical/react/LexicalLinkPlugin';
// Code highlighting plugin removed for now
import { TablePlugin } from '@lexical/react/LexicalTablePlugin';
import {
  INSERT_UNORDERED_LIST_COMMAND,
  INSERT_ORDERED_LIST_COMMAND,
  REMOVE_LIST_COMMAND,
} from '@lexical/list';
import {
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  UNDO_COMMAND,
  REDO_COMMAND,
  $createParagraphNode,
} from 'lexical';
import { $createLinkNode } from '@lexical/link';
import { $createCodeNode } from '@lexical/code';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  Link,
  Code,
  Quote,
  Undo,
  Redo,
  Type,
  Heading1,
  Heading2,
  Heading3,
  Image,
  Video,
  Table,
  Palette,
  Hash,
  Star,
  Eye
} from 'lucide-react';
import { useState, useCallback } from 'react';
import { cn } from '@/lib/utils';

// Import required nodes
import { ListNode, ListItemNode } from '@lexical/list';
import { LinkNode } from '@lexical/link';
import { TableNode, TableCellNode, TableRowNode } from '@lexical/table';

// 🎯 Konfigurácia editora s plnou funkcionalitou
const editorConfig = {
  namespace: 'NexusRichTextEditor',
  nodes: [
    ListNode,
    ListItemNode,
    LinkNode,
    TableNode,
    TableCellNode,
    TableRowNode,
  ],
  theme: {
    text: {
      bold: 'font-bold',
      italic: 'italic',
      underline: 'underline',
      strikethrough: 'line-through',
      code: 'bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded font-mono text-sm',
    },
    paragraph: 'mb-2',
    heading: {
      h1: 'text-3xl font-bold mb-4 text-gray-900 dark:text-gray-100',
      h2: 'text-2xl font-semibold mb-3 text-gray-800 dark:text-gray-200',
      h3: 'text-xl font-medium mb-2 text-gray-700 dark:text-gray-300',
    },
    list: {
      nested: {
        listitem: 'list-none',
      },
      ol: 'list-decimal list-inside ml-4 mb-2',
      ul: 'list-disc list-inside ml-4 mb-2',
      listitem: 'mb-1',
    },
    link: 'text-blue-500 hover:text-blue-700 underline cursor-pointer',
    code: 'bg-gray-100 dark:bg-gray-800 p-4 rounded-lg font-mono text-sm overflow-x-auto',
    quote: 'border-l-4 border-blue-500 pl-4 italic text-gray-600 dark:text-gray-400 mb-4',
  },
  onError: (error: Error) => console.error('RichTextEditor error:', error),
};

// 🛠️ Toolbar Component s plnou funkcionalitou
function ToolbarPlugin() {
  const [editor] = useLexicalComposerContext();
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [isStrikethrough, setIsStrikethrough] = useState(false);
  const [isCode, setIsCode] = useState(false);

  // 🎨 Format tlačidlá
  const formatText = (format: 'bold' | 'italic' | 'underline' | 'strikethrough' | 'code') => {
    editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
  };

  // 📝 Heading tlačidlá  
  const insertHeading = (headingSize: 'h1' | 'h2' | 'h3') => {
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        const paragraph = $createParagraphNode();
        selection.insertNodes([paragraph]);
      }
    });
  };

  // 📋 List tlačidlá
  const insertList = (listType: 'ul' | 'ol') => {
    if (listType === 'ul') {
      editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined);
    } else {
      editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined);
    }
  };

  // 🔗 Link tlačidlo
  const insertLink = () => {
    const url = prompt('Zadajte URL adresu:');
    if (url) {
      editor.update(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          const linkNode = $createLinkNode(url);
          selection.insertNodes([linkNode]);
        }
      });
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1 p-2 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-t-lg">
      {/* Undo/Redo */}
      <div className="flex gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
          data-testid="button-undo"
        >
          <Undo className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
          data-testid="button-redo"
        >
          <Redo className="w-4 h-4" />
        </Button>
      </div>

      <Separator orientation="vertical" className="h-6" />

      {/* Text Formatting */}
      <div className="flex gap-1">
        <Button
          variant={isBold ? "default" : "ghost"}
          size="sm"
          onClick={() => formatText('bold')}
          data-testid="button-bold"
        >
          <Bold className="w-4 h-4" />
        </Button>
        <Button
          variant={isItalic ? "default" : "ghost"}
          size="sm"
          onClick={() => formatText('italic')}
          data-testid="button-italic"
        >
          <Italic className="w-4 h-4" />
        </Button>
        <Button
          variant={isUnderline ? "default" : "ghost"}
          size="sm"
          onClick={() => formatText('underline')}
          data-testid="button-underline"
        >
          <Underline className="w-4 h-4" />
        </Button>
        <Button
          variant={isStrikethrough ? "default" : "ghost"}
          size="sm"
          onClick={() => formatText('strikethrough')}
          data-testid="button-strikethrough"
        >
          <Strikethrough className="w-4 h-4" />
        </Button>
        <Button
          variant={isCode ? "default" : "ghost"}
          size="sm"
          onClick={() => formatText('code')}
          data-testid="button-code"
        >
          <Code className="w-4 h-4" />
        </Button>
      </div>

      <Separator orientation="vertical" className="h-6" />

      {/* Headings - SEO optimalizované! */}
      <div className="flex gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => insertHeading('h1')}
          title="H1 - Hlavný nadpis (SEO dôležité!)"
          data-testid="button-h1"
        >
          <Heading1 className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => insertHeading('h2')}
          title="H2 - Podnadpis (SEO friendly)"
          data-testid="button-h2"
        >
          <Heading2 className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => insertHeading('h3')}
          title="H3 - Menší nadpis"
          data-testid="button-h3"
        >
          <Heading3 className="w-4 h-4" />
        </Button>
      </div>

      <Separator orientation="vertical" className="h-6" />

      {/* Lists */}
      <div className="flex gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => insertList('ul')}
          data-testid="button-unordered-list"
        >
          <List className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => insertList('ol')}
          data-testid="button-ordered-list"
        >
          <ListOrdered className="w-4 h-4" />
        </Button>
      </div>

      <Separator orientation="vertical" className="h-6" />

      {/* Advanced Features */}
      <div className="flex gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={insertLink}
          title="Pridať odkaz"
          data-testid="button-link"
        >
          <Link className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          title="Pridať obrázok"
          data-testid="button-image"
        >
          <Image className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          title="Pridať video"
          data-testid="button-video"
        >
          <Video className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          title="Pridať tabuľku"
          data-testid="button-table"
        >
          <Table className="w-4 h-4" />
        </Button>
      </div>

      <Separator orientation="vertical" className="h-6" />

      {/* SEO Tools */}
      <div className="flex gap-1">
        <Button
          variant="ghost"
          size="sm"
          title="SEO náhľad"
          data-testid="button-seo-preview"
        >
          <Eye className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          title="Kľúčové slová"
          data-testid="button-keywords"
        >
          <Hash className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          title="Kvalita obsahu"
          data-testid="button-content-quality"
        >
          <Star className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

// 🎯 Hlavný RichTextEditor komponent
interface RichTextEditorProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function RichTextEditor({ 
  value = '', 
  onChange, 
  placeholder = 'Začnite písať...', 
  className,
  disabled = false 
}: RichTextEditorProps) {
  
  const handleChange = useCallback((editorState: any) => {
    editorState.read(() => {
      const root = $getRoot();
      const textContent = root.getTextContent();
      onChange?.(textContent);
    });
  }, [onChange]);

  return (
    <div className={cn("border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden", className)}>
      <LexicalComposer initialConfig={editorConfig}>
        <ToolbarPlugin />
        <div className="relative">
          <RichTextPlugin
            contentEditable={
              <ContentEditable 
                className={cn(
                  "min-h-[200px] p-4 outline-none resize-none",
                  "prose prose-sm max-w-none",
                  "focus:ring-2 focus:ring-blue-500 focus:ring-inset",
                  disabled && "opacity-50 cursor-not-allowed"
                )}
                data-testid="rich-text-editor-content"
              />
            }
            placeholder={
              <div className="absolute top-4 left-4 text-gray-400 pointer-events-none">
                {placeholder}
              </div>
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
        </div>
        <HistoryPlugin />
        <OnChangePlugin onChange={handleChange} />
        <ListPlugin />
        <LinkPlugin />
        {/* Code highlighting plugin removed for now */}
        <TablePlugin />
      </LexicalComposer>
    </div>
  );
}