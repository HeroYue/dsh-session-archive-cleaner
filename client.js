/**
 * Browser half of Delete archived session.
 *
 * The plugin adds one action to an archived Session's shared right-click / More
 * menu. The confirmation dialog lives in the frame-wide shell.overlay hole and
 * uses only theme tokens and its own small controls.
 */
window.__ModuleLoader__.load({
  id: 'dsh-session-archive-cleaner',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'sessionArchiveCleaner';
    const ENDPOINT = 'sessionArchiveCleaner/delete';
    const ICON_KEY = 'sessionArchiveCleaner.trash';

    const en = {
      'menu.deleteArchived': 'Delete archived session…',
      'dialog.title': 'Permanently delete archived session?',
      'dialog.description': '“{title}” is archived. Permanently delete it? This cannot be undone.',
      'dialog.detail': 'This removes the session log, its workspace association, and its search and session caches from this computer. Files in the workspace folder are not deleted, and saved attachment copies are kept.',
      'dialog.cancel': 'Cancel',
      'dialog.delete': 'Delete permanently',
      'dialog.deleting': 'Deleting the session…',
      'dialog.unarchive': 'Unarchive instead',
      'dialog.unarchiving': 'Restoring the session…',
      'dialog.close': 'Close',
      'toast.deleted': 'Archived session deleted.',
      'toast.deletedWarnings': 'The session log was deleted, but some related data could not be cleaned up. The sidebar or search results may still show remnants.',
      'toast.unarchived': 'Session unarchived.',
      'error.notArchived': 'This session is no longer archived. Nothing was deleted.',
      'error.liveSession': 'The app could not release this live session. Restart DeepSeek Harness and try again. Nothing was deleted.',
      'error.unsafeLocation': 'The session log is in an unexpected location. Nothing was deleted.',
      'error.denied': 'This page is not allowed to delete sessions.',
      'error.generic': 'Could not delete the session: {message}',
      'error.unarchive': 'Could not unarchive the session: {message}',
      'untitled': 'Untitled',
    };

    const zh = {
      'menu.deleteArchived': '删除已归档会话…',
      'dialog.title': '永久删除已归档会话？',
      'dialog.description': '“{title}”已归档。要永久删除它吗？此操作无法撤销。',
      'dialog.detail': '将从此电脑移除该会话的日志、工作区关联以及搜索和会话缓存；不会删除工作区目录中的文件，也不会清理已保存的附件副本。',
      'dialog.cancel': '取消',
      'dialog.delete': '永久删除',
      'dialog.deleting': '正在删除会话…',
      'dialog.unarchive': '改为取消归档',
      'dialog.unarchiving': '正在恢复会话…',
      'dialog.close': '关闭',
      'toast.deleted': '已删除归档会话。',
      'toast.deletedWarnings': '会话日志已删除，但部分关联数据未能清理；侧栏或搜索结果中可能仍有残留。',
      'toast.unarchived': '会话已取消归档。',
      'error.notArchived': '该会话已不再处于归档状态，未执行删除。',
      'error.liveSession': '未能释放仍在内存中的会话。请重启 DeepSeek Harness 后重试；没有删除任何内容。',
      'error.unsafeLocation': '会话日志的位置异常，未执行删除。',
      'error.denied': '当前页面没有删除会话的权限。',
      'error.generic': '无法删除会话：{message}',
      'error.unarchive': '无法取消归档：{message}',
      'untitled': '未命名',
    };

    const CSS = `
      .dsad-overlay {
        position: fixed;
        inset: 0;
        z-index: 1000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px;
        box-sizing: border-box;
        pointer-events: auto;
      }
      .dsad-mask {
        position: absolute;
        inset: var(--dsh-frame-chrome-top, 0px) 0 0;
        background: var(--dsw-alias-bg-mask-1);
        backdrop-filter: var(--dsw-mask-blur);
        animation: dsad-enter var(--ds-transition-duration, 150ms) var(--ds-ease-in-out, ease-out);
      }
      .dsad-dialog {
        position: relative;
        z-index: 1;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        width: min(400px, 100%);
        max-height: 100%;
        overflow: auto;
        padding: 0 0 24px;
        border: 0;
        border-radius: var(--dsw-radius-panel);
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-primary);
        box-shadow: var(--dsw-elevation-prominent);
        animation: dsad-enter var(--ds-transition-duration, 150ms) var(--ds-ease-in-out, ease-out);
      }
      .dsad-dialog:focus { outline: none; }
      @keyframes dsad-enter { from { opacity: 0; } to { opacity: 1; } }
      .dsad-header {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        padding: 22px 20px 0 24px;
      }
      .dsad-titleRow { display: flex; align-items: flex-start; gap: 8px; flex: 1; min-width: 0; }
      .dsad-warning { flex: none; margin-top: 3px; color: var(--dsw-alias-state-warn-primary); }
      .dsad-title {
        margin: 0;
        font-size: 16px;
        line-height: 24px;
        font-weight: 500;
        color: var(--dsw-alias-label-primary);
      }
      .dsad-close {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        margin-top: -2px;
        padding: 0;
        border: 0;
        border-radius: var(--dsw-radius-sm);
        background: transparent;
        color: var(--dsw-alias-label-secondary);
        cursor: pointer;
      }
      .dsad-close:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
      .dsad-body {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px 24px 0;
      }
      .dsad-description,
      .dsad-detail,
      .dsad-status,
      .dsad-error {
        margin: 0;
        overflow-wrap: anywhere;
      }
      .dsad-description { font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary); }
      .dsad-detail { font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
      .dsad-status { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .dsad-error { font-size: 12px; line-height: 18px; color: var(--dsw-alias-state-error-primary); }
      .dsad-footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 8px;
        padding: 20px 24px 0;
      }
      .dsad-button {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        height: 36px;
        padding: 0 14px;
        border: none;
        border-radius: var(--dsw-radius-md);
        background: transparent;
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 14px;
        line-height: 22px;
        cursor: pointer;
      }
      .dsad-button:disabled, .dsad-close:disabled { cursor: not-allowed; opacity: 0.4; }
      .dsad-buttonOutline {
        border: 0.5px solid transparent;
        box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsh-button-outline-color, var(--dsw-alias-border-l3));
      }
      .dsad-buttonGhost { padding: 0 8px; color: var(--dsw-alias-label-secondary); }
      .dsad-buttonDanger:not(:disabled) { color: var(--dsw-alias-state-error-primary); }
      .dsad-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
      .dsad-button:active:not(:disabled) { background: var(--dsw-alias-interactive-bg-active); }
      .dsad-button:focus-visible, .dsad-close:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 2px;
      }
      .dsad-unarchive { margin-right: auto; }
      @media (max-width: 440px) {
        .dsad-unarchive { flex-basis: 100%; margin-right: 0; justify-content: flex-start; padding-left: 0; }
      }
      @media (prefers-reduced-motion: reduce) {
        .dsad-mask, .dsad-dialog { animation: none; }
      }
    `;

    function createPendingStore() {
      let snapshot = null;
      let sequence = 0;
      const listeners = new Set();
      return {
        getSnapshot: () => snapshot,
        subscribe(listener) {
          listeners.add(listener);
          return () => { listeners.delete(listener); };
        },
        show(request) {
          snapshot = { ...request, sequence: ++sequence };
          for (const listener of [...listeners]) listener();
        },
        clear() {
          if (snapshot === null) return;
          snapshot = null;
          for (const listener of [...listeners]) listener();
        },
      };
    }

    function TrashIcon() {
      return h('svg', {
        viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true, focusable: false,
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.15, strokeLinecap: 'round', strokeLinejoin: 'round',
      },
      h('path', { d: 'M2.25 4.25h11.5M5.75 4.25V2.9a.65.65 0 0 1 .65-.65h3.2a.65.65 0 0 1 .65.65v1.35' }),
      h('path', { d: 'M3.6 4.25l.65 8.4a1.2 1.2 0 0 0 1.2 1.1h5.1a1.2 1.2 0 0 0 1.2-1.1l.65-8.4' }),
      h('path', { d: 'M6.5 7v4.25M9.5 7v4.25' }));
    }

    function WarningIcon() {
      return h('svg', {
        viewBox: '0 0 20 20', width: 18, height: 18, 'aria-hidden': true, focusable: false,
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
        className: 'dsad-warning',
      },
      h('path', { d: 'M10 2.4 18 16.9H2L10 2.4Z' }),
      h('path', { d: 'M10 7.2v4.4M10 14.25h.01' }));
    }

    function CloseIcon() {
      return h('svg', {
        viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true, focusable: false,
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round',
      }, h('path', { d: 'm3.25 3.25 9.5 9.5m0-9.5-9.5 9.5' }));
    }

    function rpcFailure(result) {
      const error = new Error(result?.error?.message || 'Request failed');
      error.code = result?.error?.code;
      return error;
    }

    function errorMessage(reason, t, action) {
      const code = reason && typeof reason === 'object' ? reason.code : undefined;
      if (action === 'delete') {
        if (code === 'session-archive/not-archived') return t('error.notArchived');
        if (code === 'session-archive/live-session') return t('error.liveSession');
        if (code === 'session-archive/unsafe-location') return t('error.unsafeLocation');
        if (code === 'remote-access/denied' || code === 'gateway/invocation-unavailable') return t('error.denied');
        const message = reason instanceof Error ? reason.message : String(reason);
        return t('error.generic', { message });
      }
      const message = reason instanceof Error ? reason.message : String(reason);
      return t('error.unarchive', { message });
    }

    return {
      inject: ['slots', 'locale', 'contextMenus', 'workspaces', 'sessions', 'connection', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'session archive cleaner: locale');
        const t = ctx.locale.bind(NS);
        const pending = createPendingStore();

        ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({
          name: 'contextMenu.icon', key: ICON_KEY,
        }, TrashIcon));

        const deleteSession = async (sessionId) => {
          const result = await ctx.connection.rpc.call('/api', ENDPOINT, {
            args: { request: { sessionId } },
          });
          if (!result?.ok) throw rpcFailure(result);
          return result.value;
        };

        const refreshSessions = async () => {
          try { await ctx.sessions.refresh(); } catch (error) { console.warn('session refresh after archive deletion failed:', error); }
        };

        ctx.effect(() => ctx.contextMenus.register({
          id: 'sessionArchiveCleaner.archiveDelete',
          target: 'session',
          order: 700,
          observe: () => [ctx.workspaces.list, ctx.locale],
          resolve: (target) => {
            if (!ctx.workspaces.list.getSnapshot().archivedSessionIds.includes(target.sessionId)) return [];
            return [{
              id: 'deleteArchived',
              label: t('menu.deleteArchived'),
              icon: { key: ICON_KEY },
              danger: true,
              separatorBefore: true,
              afterContent: true,
              run: () => {
                pending.show({ sessionId: target.sessionId, title: target.displayTitle || t('untitled') });
              },
            }];
          },
        }), 'session archive cleaner: menu');

        function ConfirmOverlay({ t: translate }) {
          const request = React.useSyncExternalStore(pending.subscribe, pending.getSnapshot, pending.getSnapshot);
          if (request === null) return null;
          return h(ConfirmDialog, { key: request.sequence, request, t: translate });
        }

        function ConfirmDialog({ request, t: translate }) {
          const [busy, setBusy] = React.useState(null);
          const [error, setError] = React.useState(null);
          const [errorAction, setErrorAction] = React.useState(null);
          const dialogRef = React.useRef(null);
          const cancelRef = React.useRef(null);
          const deleteRef = React.useRef(null);
          const unarchiveRef = React.useRef(null);
          const returnFocus = React.useRef(null);
          const titleId = React.useId();
          const descriptionId = React.useId();
          const detailId = React.useId();

          const close = React.useCallback(() => {
            if (busy !== null) return;
            pending.clear();
          }, [busy]);

          React.useEffect(() => {
            returnFocus.current = document.activeElement;
            cancelRef.current?.focus();
            return () => {
              const previous = returnFocus.current;
              if (previous && previous.isConnected && typeof previous.focus === 'function') previous.focus();
            };
          }, []);

          React.useEffect(() => {
            const onKeyDown = (event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                if (busy === null) pending.clear();
                return;
              }
              if (event.key !== 'Tab') return;
              const dialog = dialogRef.current;
              if (!dialog) return;
              const focusable = [...dialog.querySelectorAll(
                'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
              )].filter((element) => !element.hasAttribute('hidden'));
              if (focusable.length === 0) {
                event.preventDefault();
                dialog.focus();
                return;
              }
              const first = focusable[0];
              const last = focusable[focusable.length - 1];
              const active = document.activeElement;
              if (!dialog.contains(active)) {
                event.preventDefault();
                (event.shiftKey ? last : first).focus();
              } else if (event.shiftKey && (active === first || active === dialog)) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && active === last) {
                event.preventDefault();
                first.focus();
              }
            };
            document.addEventListener('keydown', onKeyDown, true);
            return () => { document.removeEventListener('keydown', onKeyDown, true); };
          }, [busy]);

          // Disabling the focused button while a request is in flight can move
          // focus to the document; keep it on the dialog so the document-level
          // Tab trap remains active until the request settles.
          React.useEffect(() => {
            if (busy === null) return;
            const dialog = dialogRef.current;
            if (dialog && !dialog.contains(document.activeElement)) dialog.focus();
          }, [busy]);

          React.useEffect(() => {
            if (error === null) return;
            const target = errorAction === 'unarchive' ? unarchiveRef.current : deleteRef.current;
            target?.focus();
          }, [error, errorAction]);

          const onDelete = async () => {
            if (busy !== null) return;
            setBusy('delete');
            setError(null);
            setErrorAction(null);
            try {
              const receipt = await deleteSession(request.sessionId);
              await refreshSessions();
              pending.clear();
              if (receipt && Array.isArray(receipt.warnings) && receipt.warnings.length > 0) {
                console.warn('Archived session deletion completed with cleanup warnings:', receipt.warnings);
                ctx.contextMenus.notify(translate('toast.deletedWarnings'), false);
              } else {
                ctx.contextMenus.notify(translate('toast.deleted'), true);
              }
            } catch (reason) {
              await refreshSessions();
              setBusy(null);
              setErrorAction('delete');
              setError(errorMessage(reason, translate, 'delete'));
            }
          };

          const onUnarchive = async () => {
            if (busy !== null) return;
            setBusy('unarchive');
            setError(null);
            setErrorAction(null);
            try {
              await ctx.uiWorkspace.unarchiveSession(request.sessionId);
              pending.clear();
              ctx.contextMenus.notify(translate('toast.unarchived'), true);
            } catch (reason) {
              setBusy(null);
              setErrorAction('unarchive');
              setError(errorMessage(reason, translate, 'unarchive'));
            }
          };

          const status = busy === 'delete'
            ? translate('dialog.deleting')
            : busy === 'unarchive' ? translate('dialog.unarchiving') : null;

          const header = h('div', { className: 'dsad-header' },
            h('div', { className: 'dsad-titleRow' },
              h(WarningIcon),
              h('h2', { id: titleId, className: 'dsad-title' }, translate('dialog.title'))),
            h('button', {
              type: 'button',
              className: 'dsad-close',
              'aria-label': translate('dialog.close'),
              disabled: busy !== null,
              onClick: close,
            }, h(CloseIcon)));
          const body = h('div', { className: 'dsad-body' },
            h('p', { id: descriptionId, className: 'dsad-description' },
              translate('dialog.description', { title: request.title })),
            h('p', { id: detailId, className: 'dsad-detail' }, translate('dialog.detail')),
            status !== null && h('p', { className: 'dsad-status', role: 'status' }, status),
            error !== null && h('p', { className: 'dsad-error', role: 'alert' }, error));
          const footer = h('div', { className: 'dsad-footer' },
            h('button', {
              ref: unarchiveRef,
              type: 'button',
              className: 'dsad-button dsad-buttonGhost dsad-unarchive',
              disabled: busy !== null,
              onClick: onUnarchive,
            }, translate('dialog.unarchive')),
            h('button', {
              ref: cancelRef,
              type: 'button',
              className: 'dsad-button dsad-buttonOutline',
              disabled: busy !== null,
              onClick: close,
            }, translate('dialog.cancel')),
            h('button', {
              ref: deleteRef,
              type: 'button',
              className: 'dsad-button dsad-buttonOutline dsad-buttonDanger',
              disabled: busy !== null,
              onClick: onDelete,
            }, translate('dialog.delete')));
          const dialog = h('div', {
            ref: dialogRef,
            className: 'dsad-dialog',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-labelledby': titleId,
            'aria-describedby': `${descriptionId} ${detailId}`,
            'aria-busy': busy !== null,
            tabIndex: -1,
          }, header, body, footer);
          const mask = h('div', {
            className: 'dsad-mask',
            'aria-hidden': true,
            onMouseDown: () => { if (busy === null) pending.clear(); },
          });
          return h(React.Fragment, null,
            h('style', null, CSS),
            h('div', { className: 'dsad-overlay' }, mask, dialog));
        }

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'sessionArchiveCleaner.confirm', order: 950, locale: NS,
        }, ConfirmOverlay));
      },
    };
  },
});
