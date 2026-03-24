import { StreamingMessage } from './chat-streaming.helper';

export type MessageGroup = StreamingMessage | StreamingMessage[];

export const groupMessages = (messages: StreamingMessage[]): MessageGroup[] => {
  const groups: MessageGroup[] = [];
  let i = 0;

  while (i < messages.length) {
    const message = messages[i];

    if (message.format === 'file') {
      const fileGroup: StreamingMessage[] = [message];
      let j = i + 1;

      while (j < messages.length && messages[j].format === 'file' && messages[j].role === message.role) {
        fileGroup.push(messages[j]);
        j++;
      }

      groups.push(fileGroup);
      i = j;
    } else {
      groups.push(message);
      i++;
    }
  }

  return groups;
};

export const isFileGroup = (group: MessageGroup): group is StreamingMessage[] => {
  return Array.isArray(group);
};


