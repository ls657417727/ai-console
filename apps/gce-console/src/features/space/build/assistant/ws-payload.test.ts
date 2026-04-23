import { describe, expect, it } from 'vitest'
import {
  DEFAULT_ASSISTANT_FILE_MIME,
  toAssistantLocalMessageFiles,
  toAssistantWsFiles,
} from './ws-payload'

describe('toAssistantWsFiles', () => {
  it('转换附件结构为 websocket files 并过滤无效项', () => {
    const result = toAssistantWsFiles([
      {
        path: 'https://example.com/a/abc.docx',
        name: 'abc.docx',
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      },
      {
        filepath: 'https://example.com/b/def.pdf',
        filename: 'def.pdf',
        type: 'application/pdf',
      },
      {
        path: '   ',
        name: 'invalid',
      },
      'https://example.com/c/ghi.txt',
      {
        path: 'https://example.com/d/no-type.bin',
        name: 'no-type.bin',
        id: 'local-id',
        file_id: 'server-file-id',
      },
    ])

    expect(result).toEqual([
      {
        filepath: 'https://example.com/a/abc.docx',
        filename: 'abc.docx',
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      },
      {
        filepath: 'https://example.com/b/def.pdf',
        filename: 'def.pdf',
        type: 'application/pdf',
      },
      {
        filepath: 'https://example.com/c/ghi.txt',
        filename: 'ghi.txt',
        type: DEFAULT_ASSISTANT_FILE_MIME,
      },
      {
        filepath: 'https://example.com/d/no-type.bin',
        filename: 'no-type.bin',
        type: DEFAULT_ASSISTANT_FILE_MIME,
      },
    ])

    expect(result[3]).not.toHaveProperty('id')
    expect(result[3]).not.toHaveProperty('file_id')
  })
})

describe('toAssistantLocalMessageFiles', () => {
  it('将附件转为本地消息结构并保留预览id', () => {
    const result = toAssistantLocalMessageFiles([
      {
        filepath: 'https://example.com/a/abc.docx',
        filename: 'abc.docx',
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        id: '123',
        file_id: 'file-123',
      },
    ])

    expect(result).toEqual([
      {
        path: 'https://example.com/a/abc.docx',
        name: 'abc.docx',
        file_name: 'abc.docx',
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        data_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        id: '123',
        file_id: 'file-123',
      },
    ])
  })
})
