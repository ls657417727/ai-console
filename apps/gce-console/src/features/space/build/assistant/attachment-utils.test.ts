import { describe, expect, it } from 'vitest'
import {
  isImageAttachment,
  resolveAttachmentName,
  resolveAttachmentPreviewCandidates,
  resolveAttachmentPreviewId,
  resolveAttachmentPreviewUrl,
} from './attachment-utils'

describe('isImageAttachment', () => {
  it('优先使用 mime 类型判断图片', () => {
    expect(isImageAttachment({ type: 'image/png', name: 'a.txt' })).toBe(true)
    expect(isImageAttachment({ type: 'application/pdf', name: 'a.png' })).toBe(false)
  })

  it('mime 缺失时回退到文件后缀判断', () => {
    expect(isImageAttachment({ name: 'photo.JPG' })).toBe(true)
    expect(isImageAttachment({ path: 'https://example.com/a/b/c.webp?x=1' })).toBe(true)
    expect(isImageAttachment({ file_name: 'notes.docx' })).toBe(false)
  })
})

describe('resolveAttachmentPreviewId', () => {
  it('优先使用 id，其次 file_id', () => {
    expect(resolveAttachmentPreviewId({ id: 'abc', file_id: 'def' })).toBe('abc')
    expect(resolveAttachmentPreviewId({ file_id: 'def' })).toBe('def')
    expect(resolveAttachmentPreviewId({ fileId: 123 })).toBe('123')
    expect(resolveAttachmentPreviewCandidates({ id: 'abc', file_id: 'def', fileId: 'def' })).toEqual([
      'abc',
      'def',
    ])
  })

  it('缺少 id/file_id 时返回 undefined', () => {
    expect(resolveAttachmentPreviewId({ path: 'https://example.com/a.png' })).toBeUndefined()
  })
})

describe('resolveAttachmentPreviewUrl', () => {
  it('按约定顺序优先使用 filepath', () => {
    expect(resolveAttachmentPreviewUrl({
      filepath: 'https://example.com/from-filepath.png',
      path: 'https://example.com/from-path.png',
    })).toBe('https://example.com/from-filepath.png')
  })

  it('回退到 path/filePath/file_path/url 并去除空白', () => {
    expect(resolveAttachmentPreviewUrl({ path: '  https://example.com/from-path.png  ' })).toBe('https://example.com/from-path.png')
    expect(resolveAttachmentPreviewUrl({ filePath: 'https://example.com/from-filePath.png' })).toBe('https://example.com/from-filePath.png')
    expect(resolveAttachmentPreviewUrl({ file_path: 'https://example.com/from-file_path.png' })).toBe('https://example.com/from-file_path.png')
    expect(resolveAttachmentPreviewUrl({ url: 'https://example.com/from-url.png' })).toBe('https://example.com/from-url.png')
  })

  it('缺少可用地址时返回空字符串', () => {
    expect(resolveAttachmentPreviewUrl({})).toBe('')
    expect(resolveAttachmentPreviewUrl({ path: '   ' })).toBe('')
  })
})

describe('resolveAttachmentName', () => {
  it('按优先级返回文件名', () => {
    expect(resolveAttachmentName({ name: 'from-name.txt', file_name: 'from-file-name.txt' })).toBe('from-name.txt')
    expect(resolveAttachmentName({ file_name: 'from-file-name.txt' })).toBe('from-file-name.txt')
    expect(resolveAttachmentName({ path: 'https://example.com/a/b/demo.pdf' })).toBe('demo.pdf')
    expect(resolveAttachmentName({}, '附件')).toBe('附件')
  })
})
