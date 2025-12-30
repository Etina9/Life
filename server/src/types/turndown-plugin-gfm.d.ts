declare module 'turndown-plugin-gfm' {
  import TurndownService from 'turndown';

  export interface GfmOptions {
    strikethrough?: boolean;
    tables?: boolean;
    taskListItems?: boolean;
  }

  export function gfm(options?: GfmOptions): TurndownService.Plugin;
  export const tables: TurndownService.Plugin;
  export const strikethrough: TurndownService.Plugin;
  export const taskListItems: TurndownService.Plugin;
}
