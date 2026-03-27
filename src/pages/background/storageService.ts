// src/pages/background/storageService.ts

import type { NoteData, PageNotes } from './messageTypes';

/**
 * 存储服务接口
 * T008/T009 将实现具体存储逻辑
 */
export interface StorageServiceInterface {
  /**
   * 保存笔记到指定 URL
   */
  saveNote(url: string, note: NoteData): Promise<void>;

  /**
   * 获取指定 URL 的所有笔记
   */
  getNotes(url: string): Promise<NoteData[]>;

  /**
   * 获取指定 URL 的页面信息
   */
  getPageNotes(url: string): Promise<PageNotes | null>;

  /**
   * 删除指定笔记
   */
  deleteNote(url: string, noteId: string): Promise<void>;

  /**
   * 更新页面标题
   */
  updatePageTitle(url: string, title: string): Promise<void>;
}

/**
 * Storage Service 实现（骨架状态，T009 填充）
 */
export class StorageService implements StorageServiceInterface {
  async saveNote(url: string, note: NoteData): Promise<void> {
    console.log('[StorageService] saveNote called (not yet implemented):', url, note);
  }

  async getNotes(url: string): Promise<NoteData[]> {
    void url; // TODO: T009 - implement actual storage retrieval
    return [];
  }

  async getPageNotes(url: string): Promise<PageNotes | null> {
    void url; // TODO: T009 - implement actual storage retrieval
    return null;
  }

  async deleteNote(url: string, noteId: string): Promise<void> {
    console.log('[StorageService] deleteNote called (not yet implemented):', url, noteId);
  }

  async updatePageTitle(url: string, title: string): Promise<void> {
    console.log('[StorageService] updatePageTitle called (not yet implemented):', url, title);
  }
}

// 单例导出
export const storageService = new StorageService();
