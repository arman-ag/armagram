import { useState } from 'react';

type EmojiCategory = {
  id: string;
  icon: string;
  label: string;
  emojis: string[];
};

const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: 'smileys',
    icon: '😀',
    label: 'Smileys & people',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣',
      '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰',
      '😘', '😋', '😛', '😜', '🤪', '🤨', '🧐', '🤓',
      '😎', '🥳', '😏', '😒', '😞', '😔', '😟', '😕',
      '🙁', '😣', '😖', '😫', '😩', '🥺', '😢', '😭',
      '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶',
      '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🤭',
      '🤫', '😶', '😐', '😑', '😬', '🙄', '😴', '🤤'
    ]
  },
  {
    id: 'gestures',
    icon: '🖐️',
    label: 'Gestures',
    emojis: [
      '👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏',
      '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆',
      '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜',
      '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💅',
      '🤳', '💪', '🦾', '🦵', '🦶', '👂', '👃', '🧠',
      '👀', '👁️', '👅', '👄', '💋', '🫶', '🫰', '🫱'
    ]
  },
  {
    id: 'hearts',
    icon: '❤️',
    label: 'Hearts',
    emojis: [
      '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
      '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖',
      '💘', '💝', '💟', '♥️', '💌', '💋', '💯', '💢',
      '💥', '💫', '💦', '💨', '💬', '💭', '💤', '🫀',
      '🫂', '👩‍❤️‍👨', '💑', '💏', '👩‍❤️‍💋‍👨', '🥰', '😍', '💐'
    ]
  },
  {
    id: 'animals',
    icon: '🐶',
    label: 'Animals & nature',
    emojis: [
      '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼',
      '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🙈',
      '🙉', '🙊', '🐒', '🐔', '🐧', '🐦', '🐤', '🦆',
      '🦅', '🦉', '🐺', '🐗', '🐴', '🦄', '🐝', '🦋',
      '🐌', '🐞', '🐢', '🐍', '🦎', '🦖', '🐙', '🦑',
      '🦀', '🐡', '🐠', '🐟', '🐬', '🐳', '🐋', '🦈',
      '🐊', '🐅', '🐆', '🦓', '🦍', '🐘', '🦏', '🦒'
    ]
  },
  {
    id: 'food',
    icon: '🍔',
    label: 'Food & drink',
    emojis: [
      '🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇',
      '🍓', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝',
      '🍅', '🥑', '🍆', '🥔', '🥕', '🌽', '🌶️', '🥒',
      '🥬', '🥦', '🧄', '🧅', '🍄', '🥜', '🌰', '🍞',
      '🥐', '🥖', '🥨', '🥞', '🧇', '🧀', '🍖', '🍗',
      '🥩', '🥓', '🍔', '🍟', '🍕', '🌭', '🥪', '🥙',
      '🌮', '🌯', '🥗', '🍝', '🍜', '🍲', '🍛', '🍣',
      '🍱', '🍤', '🍙', '🍚', '🍰', '🎂', '🍫', '🍿'
    ]
  },
  {
    id: 'activities',
    icon: '⚽',
    label: 'Activities',
    emojis: [
      '⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉',
      '🎱', '🏓', '🏸', '🏒', '🏑', '🥍', '🏏', '⛳',
      '🏹', '🎣', '🤿', '🥊', '🥋', '🎽', '🛹', '🛼',
      '🛷', '⛸️', '🥌', '🎿', '⛷️', '🏂', '🪂', '🏋️',
      '🤼', '🤸', '⛹️', '🤺', '🤾', '🏌️', '🏇', '🧘',
      '🏄', '🏊', '🤽', '🚣', '🧗', '🚵', '🚴', '🏆',
      '🥇', '🥈', '🥉', '🏅', '🎖️', '🏵️', '🎫', '🎟️',
      '🎪', '🤹', '🎭', '🩰', '🎨', '🎬', '🎤', '🎧'
    ]
  },
  {
    id: 'travel',
    icon: '🚗',
    label: 'Travel & places',
    emojis: [
      '🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑',
      '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🛴', '🚲',
      '🛵', '🏍️', '🛺', '🚨', '🚔', '🚍', '🚘', '🚖',
      '🚡', '🚠', '🚟', '🚃', '🚋', '🚞', '🚝', '🚄',
      '🚅', '🚈', '🚂', '🚆', '🚇', '🚊', '🚉', '✈️',
      '🛫', '🛬', '🛩️', '💺', '🛰️', '🚀', '🛸', '🚁',
      '🛶', '⛵', '🚤', '🛥️', '🛳️', '⛴️', '🚢', '⚓',
      '⛽', '🚧', '🚦', '🚥', '🚏', '🗺️', '🗿', '🗽'
    ]
  },
  {
    id: 'objects',
    icon: '💡',
    label: 'Objects',
    emojis: [
      '⌚', '📱', '📲', '💻', '⌨️', '🖥️', '🖨️', '🖱️',
      '🕹️', '💽', '💾', '💿', '📀', '📼', '📷', '📸',
      '📹', '🎥', '📽️', '🎞️', '📞', '☎️', '📟', '📠',
      '📺', '📻', '🎙️', '🎚️', '🎛️', '🧭', '⏱️', '⏲️',
      '⏰', '🕰️', '⌛', '⏳', '📡', '🔋', '🔌', '💡',
      '🔦', '🕯️', '🧯', '💸', '💵', '💰', '🪙', '💳',
      '💎', '⚖️', '🧰', '🔧', '🔨', '⚒️', '🛠️', '⛏️',
      '🔩', '⚙️', '🧱', '⛓️', '🧲', '🔫', '💣', '🧨'
    ]
  },
  {
    id: 'symbols',
    icon: '🔣',
    label: 'Symbols',
    emojis: [
      '✅', '❌', '❎', '✔️', '☑️', '🔘', '🔴', '🟠',
      '🟡', '🟢', '🔵', '🟣', '⚫', '⚪', '🟤', '🔺',
      '🔻', '🔸', '🔹', '🔶', '🔷', '🔳', '🔲', '▪️',
      '▫️', '◾', '◽', '⬛', '⬜', '🟥', '🟧', '🟨',
      '🟩', '🟦', '🟪', '💠', '🔆', '🔅', '🔔', '🔕',
      '📣', '📢', '🔈', '🔉', '🔊', '🎵', '🎶', '🔚'
    ]
  }
];

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
}

const EmojiPicker = ({ onSelect }: EmojiPickerProps) => {
  const [activeCategoryId, setActiveCategoryId] = useState(EMOJI_CATEGORIES[0].id);
  const activeCategory =
    EMOJI_CATEGORIES.find((category) => category.id === activeCategoryId) ?? EMOJI_CATEGORIES[0];

  return (
    <div className="emoji-picker" role="dialog" aria-label="Choose an emoji">
      <div className="emoji-picker-tabs" role="tablist" aria-label="Emoji categories">
        {EMOJI_CATEGORIES.map((category) => (
          <button
            key={category.id}
            type="button"
            role="tab"
            title={category.label}
            aria-label={category.label}
            aria-selected={category.id === activeCategory.id}
            className={category.id === activeCategory.id ? 'active' : undefined}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setActiveCategoryId(category.id)}>
            {category.icon}
          </button>
        ))}
      </div>
      <div className="emoji-picker-grid" role="tabpanel" aria-label={activeCategory.label}>
        {activeCategory.emojis.map((emoji, index) => (
          <button
            key={`${emoji}-${index}`}
            type="button"
            aria-label={`Insert ${emoji}`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onSelect(emoji)}>
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
};

export default EmojiPicker;
