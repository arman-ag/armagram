import { useEffect, useRef, useState } from 'react';
import { AiOutlinePaperClip } from 'react-icons/ai';
import { BsEmojiSmile } from 'react-icons/bs';
import { IoMdSend } from 'react-icons/io';
import { useSelector } from 'react-redux';
import './chatSection.scss';
import EmojiPicker from './EmojiPicker';
import { allMessageType } from './types';

const InputSection = ({ setText, text, send, profile }: allMessageType) => {
  const inputReference = useRef<HTMLInputElement>(null);
  const inputContainerReference = useRef<HTMLDivElement>(null);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  useEffect(() => {
    inputReference.current?.focus();
    setEmojiPickerOpen(false);
  }, [profile]);
  const permission = useSelector((state: any) => state.message.sendPermission);

  useEffect(() => {
    if (!emojiPickerOpen) {
      return;
    }
    const closeOnOutsideClick = (event: MouseEvent | TouchEvent) => {
      if (!inputContainerReference.current?.contains(event.target as Node)) {
        setEmojiPickerOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setEmojiPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('touchstart', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('touchstart', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [emojiPickerOpen]);

  const textEntry = (e) => {
    setText(e.target.value);
  };

  // Insert the emoji at the caret so it can be combined with typed text.
  const addEmoji = (emoji: string) => {
    const input = inputReference.current;
    if (!input) {
      setText(`${text}${emoji}`);
      return;
    }
    const start = input.selectionStart ?? text.length;
    const end = input.selectionEnd ?? text.length;
    setText(`${text.slice(0, start)}${emoji}${text.slice(end)}`);
    requestAnimationFrame(() => {
      input.focus();
      const caretPosition = start + emoji.length;
      input.setSelectionRange(caretPosition, caretPosition);
    });
  };

  const submit = (event: React.FormEvent) => {
    setEmojiPickerOpen(false);
    send(event);
  };

  return (
    <form className="send-box" onSubmit={submit}>
      <div className="send-box-input">
        <div className="input-style" ref={inputContainerReference}>
          <button
            type="button"
            aria-label="Choose an emoji"
            aria-haspopup="dialog"
            aria-expanded={emojiPickerOpen}
            onClick={() => setEmojiPickerOpen((open) => !open)}>
            <BsEmojiSmile color="#A8ABAD" size="25px" />
          </button>
          <input
            value={text}
            placeholder="Message"
            type="text"
            onChange={textEntry}
            ref={inputReference}
          />
          <button type="button" aria-label="Attach a file">
            <AiOutlinePaperClip color="#A8ABAD" size="25px" />
          </button>
          {emojiPickerOpen && <EmojiPicker onSelect={addEmoji} />}
        </div>
      </div>
      <div className="send-box-button">
        <button type="submit" disabled={!permission}>
          <IoMdSend size="2.2rem" color="#ffffff" />
        </button>
      </div>
    </form>
  );
};

export default InputSection;
