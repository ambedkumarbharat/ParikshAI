import { useState, useRef, useEffect } from 'react';

export default function ChatInput({ onSend, disabled = false, placeholder = 'Type your message...', supportImage = false }) {
  const [message, setMessage] = useState('');
  const [image, setImage] = useState(null); // { file, previewUrl, base64Data, mimeType }
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!disabled && inputRef.current) {
      inputRef.current.focus();
    }
  }, [disabled]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (jpeg, png, webp).');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Url = reader.result;
      const base64Data = base64Url.split(',')[1];
      setImage({
        file,
        previewUrl: base64Url,
        base64Data,
        mimeType: file.type
      });
    };
    reader.readAsDataURL(file);
    e.target.value = ''; // reset
  };

  const removeImage = () => {
    setImage(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = message.trim();
    if ((!trimmed && !image) || disabled) return;
    
    // Construct inlineData for GenAI
    let imagePart = null;
    if (image) {
      imagePart = {
        inlineData: {
          data: image.base64Data,
          mimeType: image.mimeType
        }
      };
    }

    onSend(trimmed, imagePart);
    setMessage('');
    setImage(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {image && (
        <div className="relative w-20 h-20 rounded-xl border border-border overflow-hidden bg-surface-2">
          <img src={image.previewUrl} alt="Upload preview" className="w-full h-full object-cover" />
          <button 
            type="button"
            onClick={removeImage}
            className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-full text-white text-[10px] flex items-center justify-center hover:bg-danger transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="flex gap-2 items-end">
        {supportImage && (
          <div className="shrink-0 mb-1">
            <input 
              type="file" 
              accept="image/jpeg, image/png, image/webp" 
              ref={fileInputRef} 
              className="hidden" 
              onChange={handleFileChange}
            />
            <button 
              type="button"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              className="w-10 h-10 rounded-xl bg-surface-2 border border-border flex items-center justify-center text-text-muted hover:text-primary-light hover:border-primary/30 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              title="Attach Image"
            >
              📷
            </button>
          </div>
        )}
        
        <div className="flex-1 relative">
          <textarea
            ref={inputRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            placeholder={placeholder}
            rows={1}
            className="w-full bg-surface-2 border border-border focus:border-primary/50 rounded-xl px-4 py-3 text-sm text-text placeholder-text-muted outline-none resize-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ minHeight: '44px', maxHeight: '120px' }}
            onInput={(e) => {
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
            }}
          />
        </div>
        
        <button
          type="submit"
          disabled={disabled || (!message.trim() && !image)}
          className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center text-white text-lg shrink-0 hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer mb-0.5"
        >
          ↑
        </button>
      </form>
    </div>
  );
}
