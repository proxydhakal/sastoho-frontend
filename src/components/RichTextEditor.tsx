import { useRef, useEffect, useState } from 'react';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Optional: upload handler for images. Returns full image URL. Enables "Upload" tab in image modal. */
  onImageUpload?: (file: File) => Promise<string>;
}

export default function RichTextEditor({ value, onChange, placeholder = 'Enter content...', onImageUpload }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageTab, setImageTab] = useState<'upload' | 'url'>('url');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    handleInput();
  };

  const openLinkModal = () => {
    const sel = window.getSelection();
    const selectedText = sel?.toString() || '';
    setLinkText(selectedText);
    setLinkUrl('');
    setLinkModalOpen(true);
  };

  const insertLink = (e: React.FormEvent) => {
    e.preventDefault();
    const url = linkUrl.trim();
    if (!url) return;
    if (linkText.trim()) {
      document.execCommand('insertHTML', false, `<a href="${url}" target="_blank" rel="noopener noreferrer">${linkText.trim()}</a>`);
    } else {
      execCommand('createLink', url);
    }
    setLinkModalOpen(false);
  };

  const openImageModal = () => {
    setImageUrl('');
    setImageTab(onImageUpload ? 'upload' : 'url');
    setUploadError('');
    setImageModalOpen(true);
  };

  const insertImage = (url: string) => {
    if (!url.trim()) return;
    execCommand('insertImage', url.trim());
    setImageModalOpen(false);
    setImageUrl('');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImageUpload) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select an image file (JPG, PNG).');
      return;
    }
    setUploading(true);
    setUploadError('');
    try {
      const url = await onImageUpload(file);
      insertImage(url);
    } catch (err: any) {
      setUploadError(err.response?.data?.detail || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const ModalOverlay = ({ onClose, children }: { onClose: () => void; children: React.ReactNode }) => (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="bg-gray-50 border-b border-gray-300 p-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => execCommand('bold')} className="px-3 py-1 text-sm font-bold bg-white border border-gray-300 rounded hover:bg-gray-100" title="Bold">
          <strong>B</strong>
        </button>
        <button type="button" onClick={() => execCommand('italic')} className="px-3 py-1 text-sm italic bg-white border border-gray-300 rounded hover:bg-gray-100" title="Italic">
          <em>I</em>
        </button>
        <button type="button" onClick={() => execCommand('underline')} className="px-3 py-1 text-sm underline bg-white border border-gray-300 rounded hover:bg-gray-100" title="Underline">
          <u>U</u>
        </button>
        <div className="border-l border-gray-300 mx-1" />
        <button type="button" onClick={() => execCommand('formatBlock', 'h1')} className="px-3 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-100" title="Heading 1">H1</button>
        <button type="button" onClick={() => execCommand('formatBlock', 'h2')} className="px-3 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-100" title="Heading 2">H2</button>
        <button type="button" onClick={() => execCommand('formatBlock', 'h3')} className="px-3 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-100" title="Heading 3">H3</button>
        <button type="button" onClick={() => execCommand('formatBlock', 'p')} className="px-3 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-100" title="Paragraph">P</button>
        <div className="border-l border-gray-300 mx-1" />
        <button type="button" onClick={() => execCommand('insertUnorderedList')} className="px-3 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-100" title="Bullet List">•</button>
        <button type="button" onClick={() => execCommand('insertOrderedList')} className="px-3 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-100" title="Numbered List">1.</button>
        <div className="border-l border-gray-300 mx-1" />
        <button type="button" onClick={openLinkModal} className="px-3 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-100" title="Insert Link">
          <span className="text-blue-600">🔗</span> Link
        </button>
        <button type="button" onClick={openImageModal} className="px-3 py-1 text-sm bg-white border border-gray-300 rounded hover:bg-gray-100" title="Insert Image">
          <span>🖼️</span> Image
        </button>
      </div>

      {/* Editor */}
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        className="min-h-[400px] p-4 focus:outline-none prose max-w-none"
        style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
        data-placeholder={placeholder}
        suppressContentEditableWarning
      />

      {/* Link Modal */}
      {linkModalOpen && (
        <ModalOverlay onClose={() => setLinkModalOpen(false)}>
          <h3 className="text-lg font-bold text-gray-900 mb-4">Insert Link</h3>
          <form onSubmit={insertLink} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">URL *</label>
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                placeholder="https://example.com"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Link text (optional)</label>
              <input
                type="text"
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                placeholder="Leave empty to use selected text or URL"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setLinkModalOpen(false)} className="px-4 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-[#2A7B9B] text-white rounded-lg font-semibold hover:bg-blue-700">
                Insert Link
              </button>
            </div>
          </form>
        </ModalOverlay>
      )}

      {/* Image Modal */}
      {imageModalOpen && (
        <ModalOverlay onClose={() => setImageModalOpen(false)}>
          <h3 className="text-lg font-bold text-gray-900 mb-4">Insert Image</h3>
          {onImageUpload && (
            <div className="flex gap-2 mb-4 border-b border-gray-200">
              <button
                type="button"
                onClick={() => setImageTab('upload')}
                className={`px-4 py-2 text-sm font-semibold ${imageTab === 'upload' ? 'text-[#2A7B9B] border-b-2 border-[#2A7B9B]' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Upload
              </button>
              <button
                type="button"
                onClick={() => setImageTab('url')}
                className={`px-4 py-2 text-sm font-semibold ${imageTab === 'url' ? 'text-[#2A7B9B] border-b-2 border-[#2A7B9B]' : 'text-gray-600 hover:text-gray-900'}`}
              >
                Image URL
              </button>
            </div>
          )}
          {imageTab === 'upload' && onImageUpload ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="text-sm text-gray-500 mt-2">
                  {uploading ? 'Uploading...' : 'Click to select image (JPG, PNG, max 1MB)'}
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png"
                onChange={handleImageUpload}
                disabled={uploading}
                className="hidden"
              />
              {uploadError && <p className="text-sm text-red-600">{uploadError}</p>}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                insertImage(imageUrl);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Image URL *</label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2A7B9B] outline-none"
                  placeholder="https://example.com/image.jpg"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setImageModalOpen(false)} className="px-4 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[#2A7B9B] text-white rounded-lg font-semibold hover:bg-blue-700">
                  Insert Image
                </button>
              </div>
            </form>
          )}
          {imageTab === 'upload' && !uploading && (
            <button type="button" onClick={() => setImageModalOpen(false)} className="mt-4 w-full px-4 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50">
              Close
            </button>
          )}
        </ModalOverlay>
      )}

      <style>{`
        [contenteditable][data-placeholder]:empty:before {
          content: attr(data-placeholder);
          color: #9ca3af;
          pointer-events: none;
        }
        [contenteditable] { outline: none; }
        [contenteditable]:focus { outline: 2px solid #2A7B9B; outline-offset: -2px; }
      `}</style>
    </div>
  );
}
