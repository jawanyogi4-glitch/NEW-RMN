// Mock markdown component and its dependencies to avoid ES module issues
jest.mock('@/components/markdown-v2/markdown.component', () => ({
  __esModule: true,
  default: () => null,
  MarkdownComponent: () => null,
}));

jest.mock('@/components/markdown-v2/chart-renderer.component', () => ({
  ChartRendererComponent: () => null,
}));

jest.mock('@/components/markdown-v2/image-grid.component', () => ({
  ImageGrid: () => null,
}));

jest.mock('@/components/markdown-v2/table-renderer.component', () => ({
  TableRenderer: () => null,
}));

import { removeScratchpadTags } from './streaming-message.component';

describe('removeScratchpadTags', () => {
  describe('Complete scratchpad tags', () => {
    it('should remove complete scratchpad tags with content', () => {
      const input = 'Hello <scratchpad>{"id":"123","data":"test"}</scratchpad> World';
      const result = removeScratchpadTags(input);
      expect(result).toBe('Hello World');
    });

    it('should remove complete scratchpad tags with multiline content', () => {
      const input = `Before
<scratchpad>
{
  "id": "123",
  "data": "test"
}
</scratchpad>
After`;
      const result = removeScratchpadTags(input);
      expect(result).toBe('Before\nAfter');
    });

    it('should remove multiple complete scratchpad blocks', () => {
      const input = 'Start <scratchpad>{"a":1}</scratchpad> Middle <scratchpad>{"b":2}</scratchpad> End';
      const result = removeScratchpadTags(input);
      expect(result).toBe('Start Middle End');
    });

    it('should handle case-insensitive tags', () => {
      const input = 'Text <SCRATCHPAD>{"test":true}</SCRATCHPAD> More';
      const result = removeScratchpadTags(input);
      expect(result).toBe('Text More');
    });

    it('should handle mixed case tags', () => {
      const input = 'Text <ScratchPad>{"test":true}</ScratchPad> More';
      const result = removeScratchpadTags(input);
      expect(result).toBe('Text More');
    });
  });

  describe('Incomplete scratchpad tags during streaming', () => {
    describe('Progressive partial tags from earliest stages', () => {
      it('should handle content ending with just <', () => {
        const input = 'Hello <';
        const result = removeScratchpadTags(input);
        expect(result).toBe('Hello <');
      });

      it('should handle content ending with <s', () => {
        const input = 'Hello <s';
        const result = removeScratchpadTags(input);
        expect(result).toBe('Hello <s');
      });

      it('should handle content ending with <sc', () => {
        const input = 'Hello <sc';
        const result = removeScratchpadTags(input);
        expect(result).toBe('Hello <sc');
      });

      it('should handle content ending with <scr', () => {
        const input = 'Hello <scr';
        const result = removeScratchpadTags(input);
        // <scr at the end is a partial scratchpad tag, so it should be removed
        expect(result).toBe('Hello');
      });

      it('should handle content ending with <scra', () => {
        const input = 'Hello <scra';
        const result = removeScratchpadTags(input);
        // <scra at the end is a partial scratchpad tag, so it should be removed
        expect(result).toBe('Hello');
      });

      it('should remove incomplete opening tag starting from <scrat', () => {
        const input = 'Hello <scrat';
        const result = removeScratchpadTags(input);
        expect(result).toBe('Hello');
      });

      it('should remove incomplete opening tag <scratch', () => {
        const input = 'Hello <scratch';
        const result = removeScratchpadTags(input);
        expect(result).toBe('Hello');
      });

      it('should remove incomplete opening tag <scratchp', () => {
        const input = 'Hello <scratchp';
        const result = removeScratchpadTags(input);
        expect(result).toBe('Hello');
      });

      it('should remove incomplete opening tag <scratchpa', () => {
        const input = 'Hello <scratchpa';
        const result = removeScratchpadTags(input);
        expect(result).toBe('Hello');
      });

      it('should remove incomplete opening tag <scratchpad', () => {
        const input = 'Hello <scratchpad';
        const result = removeScratchpadTags(input);
        expect(result).toBe('Hello');
      });

      it('should remove complete opening tag without closing tag', () => {
        const input = 'Hello <scratchpad>{"id":"123","data":"test"}';
        const result = removeScratchpadTags(input);
        expect(result).toBe('Hello');
      });
    });

    it('should remove partial tag with content', () => {
      const input = 'Hello <scratchpad>{"id":"123","data":"test"} and more content';
      const result = removeScratchpadTags(input);
      expect(result).toBe('Hello');
    });

    it('should handle case-insensitive partial tags', () => {
      const input = 'Hello <SCRAT';
      const result = removeScratchpadTags(input);
      expect(result).toBe('Hello');
    });
  });

  describe('Real-world streaming scenarios', () => {
    it('should handle tag split across chunks: < then scr', () => {
      const input = 'Hello <scr';
      const result = removeScratchpadTags(input);
      expect(result).toBe('Hello');
    });

    it('should handle tag split across chunks: <scr then atchpad>', () => {
      const input = 'Hello <scratchpad>{"id":"123"}';
      const result = removeScratchpadTags(input);
      expect(result).toBe('Hello');
    });

    it('should handle complete tag followed by content', () => {
      const input = '<scratchpad>{"id":"123"}</scratchpad>\n\nExcellent! I\'ve successfully created';
      const result = removeScratchpadTags(input);
      expect(result).toBe("Excellent! I've successfully created");
    });

    it('should handle partial tag at the end of stream', () => {
      const input = 'Some text <scrat';
      const result = removeScratchpadTags(input);
      expect(result).toBe('Some text');
    });

    it('should handle URL-encoded content in scratchpad', () => {
      const input = '<scratchpad>{"data":"%5B%0A%20%20%7B%0A"}</scratchpad>After';
      const result = removeScratchpadTags(input);
      expect(result).toBe('After');
    });
  });

  describe('Edge cases', () => {
    it('should handle empty string', () => {
      const result = removeScratchpadTags('');
      expect(result).toBe('');
    });

    it('should handle null/undefined by returning as-is', () => {
      // @ts-expect-error - testing edge case
      expect(removeScratchpadTags(null)).toBe(null);
      // @ts-expect-error - testing edge case
      expect(removeScratchpadTags(undefined)).toBe(undefined);
    });

    it('should handle content with no scratchpad tags', () => {
      const input = 'This is normal content without any tags';
      const result = removeScratchpadTags(input);
      expect(result).toBe('This is normal content without any tags');
    });

    it('should handle content with only scratchpad', () => {
      const input = '<scratchpad>{"test":true}</scratchpad>';
      const result = removeScratchpadTags(input);
      expect(result).toBe('');
    });

    it('should handle whitespace around scratchpad', () => {
      const input = '  <scratchpad>{"test":true}</scratchpad>  ';
      const result = removeScratchpadTags(input);
      expect(result).toBe('');
    });

    it('should preserve content before incomplete tag', () => {
      const input = 'Important message here <scrat';
      const result = removeScratchpadTags(input);
      expect(result).toBe('Important message here');
    });

    it('should not match <scrat in the middle of other text', () => {
      const input = 'This is a description about scratch paper';
      const result = removeScratchpadTags(input);
      expect(result).toBe('This is a description about scratch paper');
    });

    it('should handle nested-like structures (not actual nesting)', () => {
      const input = '<scratchpad>{"tag":"<scratchpad>"}</scratchpad>After';
      const result = removeScratchpadTags(input);
      expect(result).toBe('After');
    });
  });

  describe('Complex scenarios from actual stream', () => {
    it('should handle the actual stream pattern from stream_response.txt', () => {
      // Using a simplified but representative example from the actual stream
      const scratchpadData = [
        '{"id":"b5b5e1b4-0c8a-4b8a-b6c6-c2b4e1f8a9d2",',
        '"data":"%5B%0A%20%20%7B%0A%20%20%20%20%22output%22%3A%20%22Excellent!%20I%27ve%20successfully',
        '%20created%20the%20creative%20for%20your%20%5C%22Comfort%20Collection%20-%20Mobile%20Focus',
        '%5C%22%20ad%20item!%20%F0%9F%8E%89%5Cn%5Cn%23%23%20%E2%9C%85%20**Creative%20Created',
        '%20Successfully!**%5Cn%5Cn**%5C%22Premium%20Comfort%20Collection%20-%20Mobile%20Display',
        '%5C%22**%20(ID%3A%2052421)%5Cn%5Cn%7C%20Field%20%7C%20Value%20%7C%5Cn%7C-------%7C--------%7C',
        '%5Cn%7C%20**Ad%20Item**%20%7C%20Comfort%20Collection%20-%20Mobile%20Focus%20(ID%3A%2029468)',
        '%20%7C%5Cn%7C%20**Campaign**%20%7C%20Welcome%202026%20(ID%3A%2016332)%20%7C%5Cn%7C%20**Creative',
        '%20Type**%20%7C%20Display%20%7C%5Cn%7C%20**Image%20URL**%20%7C%20https%3A//play-lh.googleusercontent.com',
        '/IReF0M6RHOtSXocdx32B9U-S5eBPcInmKF1XYr_M1oK348Ys2DAMMUX6doflWq5TUg%3Dw526-h296-rw%20%7C',
        '%5Cn%7C%20**Dimensions**%20%7C%20526x296%20%7C%5Cn%7C%20**Status**%20%7C%20Active%20%7C',
        '%5Cn%7C%20**Theme**%20%7C%20%5C%22New%20Year%2C%20New%20Comfort%5C%22%20%7C%5Cn%5Cn%F0%9F%8E%AF',
        '%20**Perfect!**%20Your%20complete%20campaign%20setup%20is%20now%20ready%3A%5Cn%5Cn%E2%9C%85',
        '%20Campaign%3A%20%5C%22Welcome%202026%5C%22%20%5Cn%E2%9C%85%20Ad%20Item%3A%20%5C%22Comfort',
        '%20Collection%20-%20Mobile%20Focus%5C%22%20%5Cn%E2%9C%85%20Creative%3A%20%5C%22Premium%20Comfort',
        '%20Collection%20-%20Mobile%20Display%5C%22%5Cn%5CnYour%20mobile-focused%20display%20ad',
        '%20promoting%20premium%20comfort%20products%20is%20now%20live%20and%20ready%20to%20welcome',
        '%20customers%20to%202026%20with%20cozy%20comfort!%20%F0%9F%9B%8F%EF%B8%8F%E2%9C%A8%22%2C%0A',
        '%20%20%20%20%22intermediateSteps%22%3A%20%5B%0A%20%20%20%20%20%20%7B%0A%20%20%20%20%20%20%20%20',
        '%22type%22%3A%20%22agent_action%22%2C%0A%20%20%20%20%20%20%20%20%22data%22%3A%20%7B%0A',
        '%20%20%20%20%20%20%20%20%20%20%22messages%22%3A%20%5B%0A%20%20%20%20%20%20%20%20%20%20%20%20',
        '%7B%0A%20%20%20%20%20%20%20%20%20%20%20%20%20%20%22lc%22%3A%201%2C%0A%20%20%20%20%20%20%20%20',
        '%20%20%20%20%20%20%22type%22%3A%20%22constructor%22%2C%0A%20%20%20%20%20%20%20%20%20%20%20%20',
        '%20%20%22id%22%3A%20%5B%0A%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%22langchain_core',
        '%22%2C%0A%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%22messages%22%2C%0A%20%20%20%20%20%20',
        '%20%20%20%20%20%20%20%20%20%20%22AIMessageChunk%22%0A%20%20%20%20%20%20%20%20%20%20%20%20',
        '%20%20%5D%2C%0A%20%20%20%20%20%20%20%20%20%20%20%20%20%20%22kwargs%22%3A%20%7B%0A%20%20%20%20',
        '%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%22content%22%3A%20%5B%0A%20%20%20%20%20%20',
        '%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%7B%0A%20%20%20%20%20%20%20%20%20%20',
        '%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%22type%22%3A%20%22text%22%2C%0A',
        '%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%20%22text%22%3A%20%22Perfect!%20Now',
        '%20I","name":"Campaign_Creation_Agent","type":"toolresult","children":[],"originalId":',
        '"toolu_01Ky2MYcHhEHNhLgCCZGgxRp"}',
      ].join('');
      const input = `<scratchpad>${scratchpadData}</scratchpad>\n\nExcellent! I've successfully created the creative`;
      const result = removeScratchpadTags(input);
      expect(result).toBe("Excellent! I've successfully created the creative");
    });

    it('should handle partial tag during streaming (simulating chunk by chunk)', () => {
      // Simulating the streaming chunks from stream_response.txt
      const chunk1 = '<';
      const chunk2 = chunk1 + 'scr';
      const chunk3 = chunk2 + 'atchpad>{"id":"123"}';

      expect(removeScratchpadTags(chunk1)).toBe('<');
      expect(removeScratchpadTags(chunk2)).toBe('');
      expect(removeScratchpadTags(chunk3)).toBe('');
    });
  });
});
