<template>
  <button v-if="visible" class="assistant-backdrop" aria-label="关闭 AI 助手" @click="handleClose" />
  <aside v-show="visible" class="assistant-panel" aria-label="AI 助手">
    <header class="assistant-header">
      <span class="header-title"><el-icon><MagicStick /></el-icon> AI 助手</span>
      <el-button text circle aria-label="关闭 AI 助手" @click="handleClose"><el-icon><Close /></el-icon></el-button>
    </header>

    <div v-if="visible" class="assistant-content">
      <el-tabs v-model="activeTab" class="assistant-tabs" style="width: 100%">
        <!-- AI 对话页签 -->
        <el-tab-pane label="AI 对话" name="chat">
          <div class="chat-tab-content">
            <!-- 对话列表侧边栏 -->
            <div class="conversation-controls">
              <el-button size="small" :aria-expanded="showHistory" @click="showHistory = !showHistory"><el-icon><Clock /></el-icon> 对话历史</el-button>
              <el-button size="small" type="primary" plain @click="handleNewConversation"><el-icon><Plus /></el-icon> 新对话</el-button>
            </div>
            <div v-if="showHistory" class="conversation-sidebar">
              <div class="conversation-list">
                <div
                  v-for="conv in aiStore.conversations"
                  :key="conv.id"
                  :class="['conversation-item', { active: aiStore.currentConversation?.id === conv.id }]"
                  @click="handleSelectConversation(conv)"
                  @contextmenu.prevent="showContextMenu($event, conv)"
                >
                  <span class="conv-title">{{ conv.title || '新对话' }}</span>
                  <el-icon class="conv-delete" @click.stop="handleDeleteConversation(conv.id)"><Delete /></el-icon>
                </div>
              </div>
            </div>

            <!-- 主内容区 -->
            <div class="main-area">
              <!-- 提供商和模型选择 -->
              <div class="provider-section">
                <AIProviderSelect
                  v-model:provider="aiStore.config.provider"
                  v-model:model="aiStore.config.model"
                />
                <!-- 上下文信息 + 清除按钮 -->
                <div v-if="aiStore.contextInfo && aiStore.currentConversation" class="context-info-bar">
                  <span class="context-stat">
                    📊 {{ aiStore.contextInfo.usedRounds }}/{{ aiStore.contextInfo.maxRounds }} 轮对话
                    · {{ aiStore.contextInfo.totalTokens.toLocaleString() }} tokens
                  </span>
                  <el-popconfirm title="确定清除上下文？AI将不再记住之前的对话内容" @confirm="handleClearContext">
                    <template #reference>
                      <el-button size="small" type="warning" plain :disabled="aiStore.isStreaming">🗑 清除上下文</el-button>
                    </template>
                  </el-popconfirm>
                </div>
              </div>

              <!-- 快捷操作按钮 -->
              <div class="quick-actions">
                <el-button
                  v-for="action in quickActions"
                  :key="action.type"
                  size="small"
                  :loading="action.loading"
                  @click="handleQuickAction(action.type)"
                >
                  {{ action.label }}
                </el-button>
              </div>

              <!-- 对话区域 -->
              <div ref="chatContainer" class="chat-area">
                <div class="chat-messages">
                  <div v-if="quickResult" class="quick-result">
                    <div class="quick-result-header">AI 生成结果 <el-button size="small" text @click="quickResult = ''">清除</el-button></div>
                    <div class="quick-result-text">{{ quickResult }}</div>
                    <el-button size="small" type="primary" link @click="emit('insert', quickResult)">插入笔记</el-button>
                  </div>
                  <el-empty v-if="displayMessages.length === 0 && !aiStore.isStreaming && !quickResult" description="试试总结当前笔记，或向 AI 提问" :image-size="68" />
                  <div
                    v-for="(msg, index) in displayMessages"
                    :key="index"
                    :class="['message', msg.role]"
                  >
                    <div class="message-content">
                      <div class="message-role">{{ msg.role === 'user' ? '我' : 'AI助手' }}</div>
                      <div class="message-text">{{ msg.content }}</div>
                    </div>
                  </div>

                  <!-- 流式输出 -->
                  <div v-if="aiStore.isStreaming" class="message assistant streaming">
                    <div class="message-content">
                      <div class="message-role">AI助手</div>
                      <div class="message-text">
                        {{ aiStore.streamMessage || '思考中...' }}
                        <span class="cursor">|</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 输入区域 -->
              <div class="input-area">
                <el-input
                  v-model="inputMessage"
                  type="textarea"
                  :rows="3"
                  placeholder="向 AI 提问（Enter 发送）"
                  @keydown="handleKeyDown"
                />
                <div class="input-actions">
                  <el-button
                    v-if="aiStore.isStreaming"
                    type="danger"
                    @click="handleStopGeneration"
                  >
                    ⏹ 停止生成
                  </el-button>
                  <el-button
                    type="primary"
                    :loading="aiStore.isStreaming"
                    @click="handleSend"
                    :disabled="!inputMessage.trim()"
                  >
                    <el-icon v-if="!aiStore.isStreaming"><Promotion /></el-icon>
                    {{ aiStore.isStreaming ? '生成中...' : '发送' }}
                  </el-button>
                </div>
              </div>
            </div>
          </div>
        </el-tab-pane>

        <!-- AI 建议页签 -->
        <el-tab-pane label="智能建议" name="suggestion">
          <div class="suggestion-tab-content">
            <div class="suggestion-header"><h4>关联笔记</h4><p class="suggestion-hint">发现与当前笔记相关的知识。</p></div>
            <div v-loading="loadingSuggestions" class="suggestion-list">
              <el-empty v-if="!suggestedNotes.length && !loadingSuggestions" description="暂无关联建议" :image-size="60" />
              <div v-for="note in suggestedNotes" :key="note.id" class="suggested-note-item" role="button" tabindex="0" @click="handleOpenNote(note.id)" @keydown.enter="handleOpenNote(note.id)">
                <div class="note-info"><span class="note-title">{{ note.title || '未命名笔记' }}</span><div class="note-tags"><el-tag v-for="tag in note.tags || []" :key="tag" size="small">{{ tag }}</el-tag></div></div>
                <el-icon><ArrowRight /></el-icon>
              </div>
            </div>
            <div class="suggestion-actions"><el-button :loading="loadingSuggestions" @click="fetchSuggestions">刷新建议</el-button></div>
          </div>
        </el-tab-pane>

        <!-- 知识审计页签 -->
        <el-tab-pane label="知识审计" name="audit">
          <div class="audit-tab-content">
            <div class="audit-header">
              <h4>知识冲突与重复检测</h4>
              <p class="audit-hint">AI 将扫描您的笔记，发现潜在的逻辑矛盾或过度重复的内容。</p>
              <el-button type="primary" @click="handleRunAudit" :loading="loadingAudit">
                <el-icon><Search /></el-icon> 开始全局审计
              </el-button>
            </div>

            <div v-loading="loadingAudit" class="audit-results">
              <el-empty v-if="auditResults.length === 0 && !loadingAudit" description="暂无审计发现" />
              <div
                v-for="(res, index) in auditResults"
                :key="index"
                class="audit-item"
              >
                <div class="audit-pair">
                  <span class="note-link" @click="handleOpenNote(res.noteA.id)">{{ res.noteA.title }}</span>
                  <el-icon><Switch /></el-icon>
                  <span class="note-link" @click="handleOpenNote(res.noteB.id)">{{ res.noteB.title }}</span>
                </div>
                <div class="audit-analysis">
                  <div class="analysis-label">AI 分析建议：</div>
                  <p>{{ res.analysis }}</p>
                </div>
              </div>
            </div>
          </div>
        </el-tab-pane>

      </el-tabs>
    </div>

    <!-- 右键菜单 -->
    <div
      v-if="contextMenuVisible"
      class="context-menu"
      :style="{ left: contextMenuX + 'px', top: contextMenuY + 'px' }"
    >
      <div class="context-menu-item" @click="handleRenameConversation">重命名</div>
      <div class="context-menu-item danger" @click="handleDeleteFromMenu">删除</div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Close, Promotion, Delete, ArrowRight, MagicStick, Clock, Plus, Search, Switch } from '@element-plus/icons-vue';
import { useAIStore } from '@/stores/ai';
import { useNoteStore } from '@/stores/note';
import AIProviderSelect from './AIProviderSelect.vue';
import type { AIConversation, AIChatMessage } from '@/types';
import { suggestRelations, extractTasks } from '@/api/ai';
import { getToken } from '@/utils/storage';

const props = defineProps<{
  visible: boolean;
  noteId?: number;
  noteContent?: string;
}>();

const emit = defineEmits<{
  'update:visible': [value: boolean];
  'insert': [content: string];
}>();

const aiStore = useAIStore();
const noteStore = useNoteStore();
const router = useRouter();

const visible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
});

const inputMessage = ref('');
const showHistory = ref(false);
const quickResult = ref('');
const chatContainer = ref<HTMLElement>();
let abortController: AbortController | null = null;

// 右键菜单
const contextMenuVisible = ref(false);
const contextMenuX = ref(0);
const contextMenuY = ref(0);
const contextMenuTarget = ref<AIConversation | null>(null);

const quickActions = ref([
  { type: 'summarize', label: '总结全文', loading: false },
  { type: 'tasks', label: '提炼待办', loading: false },
  { type: 'optimize', label: '润色文本', loading: false },
  { type: 'expand', label: '扩写', loading: false },
  { type: 'rewrite', label: '改写', loading: false }
]);

const activeTab = ref('chat');
const suggestedNotes = ref<any[]>([]);
const loadingSuggestions = ref(false);

const auditResults = ref<any[]>([]);
const loadingAudit = ref(false);

const handleRunAudit = async () => {
  loadingAudit.value = true;
  try {
    const res = await import('@/api/ai').then(m => m.detectConflicts());
    auditResults.value = res || [];
  } catch (error) {
    ElMessage.error('审计失败');
  } finally {
    loadingAudit.value = false;
  }
};

const displayMessages = computed(() => {
  return aiStore.currentConversation?.messages || [];
});

const handleNewConversation = () => {
  aiStore.newConversation();
  quickResult.value = '';
  showHistory.value = false;
};

const handleSelectConversation = async (conv: AIConversation) => {
  try {
    await aiStore.fetchConversation(conv.id);
    showHistory.value = false;
    await nextTick();
    scrollToBottom();
  } catch (e) {
    ElMessage.error('加载对话失败');
  }
};

const handleDeleteConversation = async (id: number) => {
  try {
    await ElMessageBox.confirm('确定要删除这个对话吗？', '提示', { type: 'warning' });
    await aiStore.deleteConversation(id);
    ElMessage.success('已删除');
  } catch {}
};

const showContextMenu = (e: MouseEvent, conv: AIConversation) => {
  contextMenuTarget.value = conv;
  contextMenuX.value = e.clientX;
  contextMenuY.value = e.clientY;
  contextMenuVisible.value = true;
};

const handleRenameConversation = async () => {
  if (!contextMenuTarget.value) return;
  contextMenuVisible.value = false;
  try {
    const { value } = await ElMessageBox.prompt('请输入新标题', '重命名对话', {
      inputValue: contextMenuTarget.value.title,
      confirmButtonText: '确定',
      cancelButtonText: '取消'
    });
    if (value) {
      // Call API to rename
      const token = getToken();
      await fetch(`/api/ai/conversations/${contextMenuTarget.value.id}/rename`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: value })
      });
      contextMenuTarget.value.title = value;
      ElMessage.success('已重命名');
    }
  } catch {}
};

const handleDeleteFromMenu = async () => {
  if (!contextMenuTarget.value) return;
  contextMenuVisible.value = false;
  await handleDeleteConversation(contextMenuTarget.value.id);
};

const handleStopGeneration = () => {
  if (abortController) {
    abortController.abort();
    abortController = null;
  }
  aiStore.isStreaming = false;
  aiStore.streamMessage = '';
};

const handleClearContext = async () => {
  if (!aiStore.currentConversation?.id) return;
  try {
    await aiStore.clearContext(aiStore.currentConversation.id);
    // Reload conversation to reflect cleared messages
    await aiStore.fetchConversation(aiStore.currentConversation.id);
    ElMessage.success('上下文已清除');
  } catch {
    ElMessage.error('清除失败');
  }
};

const handleQuickAction = async (type: string) => {
  if (!props.noteId || noteStore.currentNote?.id !== props.noteId) {
    ElMessage.warning('请先保存当前笔记');
    return;
  }
  const action = quickActions.value.find(a => a.type === type);
  if (action) {
    action.loading = true;
    try {
      const selectedNote = noteStore.currentNote;
      const sourceContent = props.noteContent ?? selectedNote.content;
      const content = type === 'tasks'
        ? (await extractTasks(sourceContent)).map(task => '- ' + task).join('\n')
        : await aiStore.generateContent(type as 'summarize' | 'optimize' | 'expand' | 'rewrite', sourceContent, selectedNote.id);
      quickResult.value = content || '暂无生成结果';
      await nextTick();
      scrollToBottom();
    } catch (error) {
      ElMessage.error('生成失败');
    } finally {
      action.loading = false;
    }
  }
};

const handleSend = async () => {
  if (!inputMessage.value.trim() || aiStore.isStreaming) return;
  const content = inputMessage.value.trim();
  inputMessage.value = '';
  try {
    await aiStore.sendMessage(content, props.noteId, (ctrl: AbortController) => {
      abortController = ctrl;
    });
    await nextTick();
    scrollToBottom();
  } catch (error: any) {
    if (error.name !== 'AbortError') {
      ElMessage.error('发送失败');
    }
  }
};

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    handleSend();
  }
};

const fetchSuggestions = async () => {
  if (!props.noteId) return;
  loadingSuggestions.value = true;
  try {
    const res = await suggestRelations(props.noteId);
    suggestedNotes.value = res;
  } catch (error) {
    console.error('获取建议失败:', error);
  } finally {
    loadingSuggestions.value = false;
  }
};

const handleOpenNote = (id: number) => {
  router.push(`/notes/${id}`);
};

const handleClose = () => { visible.value = false; };

const scrollToBottom = () => {
  if (chatContainer.value) {
    chatContainer.value.scrollTop = chatContainer.value.scrollHeight;
  }
};

watch(() => aiStore.streamMessage, () => {
  nextTick(() => scrollToBottom());
});

watch(visible, async (val) => {
  if (val) {
    await aiStore.fetchConversations();
    if (activeTab.value === 'suggestion') {
      fetchSuggestions();
    }
  }
  if (!val) {
    contextMenuVisible.value = false;
  }
});

watch(activeTab, (val) => {
  if (val === 'suggestion') {
    fetchSuggestions();
  }
});

// 面板卸载时移除全局监听，避免重复注册。
const dismissMenu = () => { contextMenuVisible.value = false; };
const dismissOnEscape = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && visible.value) handleClose();
};
onMounted(() => {
  document.addEventListener('click', dismissMenu);
  document.addEventListener('keydown', dismissOnEscape);
});
onBeforeUnmount(() => {
  document.removeEventListener('click', dismissMenu);
  document.removeEventListener('keydown', dismissOnEscape);
  abortController?.abort();
});
</script>

<style scoped lang="scss">
.assistant-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  .header-title { font-size: 16px; font-weight: 600; }
}

.assistant-content {
  display: flex;
  height: calc(100vh - 80px);
  gap: 12px;
}

.assistant-tabs {
  height: 100%;
  display: flex;
  flex-direction: column;

  :deep(.el-tabs__content) {
    flex: 1;
    overflow: hidden;
  }
  :deep(.el-tab-pane) {
    height: 100%;
  }
}

.chat-tab-content {
  display: flex;
  height: 100%;
  gap: 12px;
}

.audit-tab-content {
  padding: 16px;
  height: 100%;
  display: flex;
  flex-direction: column;

  .audit-header {
    margin-bottom: 24px;
    h4 { margin: 0 0 8px 0; font-size: 16px; }
    .audit-hint { font-size: 13px; color: var(--el-text-color-secondary); margin-bottom: 16px; }
  }

  .audit-results {
    flex: 1;
    overflow-y: auto;

    .audit-item {
      background: var(--el-fill-color-blank);
      border: 1px solid var(--el-border-color-lighter);
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 16px;
      transition: all 0.2s;

      &:hover {
        border-color: var(--el-color-warning);
        box-shadow: var(--el-box-shadow-light);
      }

      .audit-pair {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 12px;
        color: var(--el-text-color-secondary);

        .note-link {
          font-weight: 600;
          color: var(--brand-primary);
          cursor: pointer;
          &:hover { text-decoration: underline; }
        }
      }

      .audit-analysis {
        background: var(--el-fill-color-light);
        padding: 12px;
        border-radius: 8px;
        font-size: 13px;

        .analysis-label {
          font-weight: 600;
          color: var(--el-text-color-primary);
          margin-bottom: 4px;
        }

        p { margin: 0; line-height: 1.6; color: var(--el-text-color-regular); }
      }
    }
  }
}

.suggestion-tab-content {
  padding: 12px;
  height: 100%;
  display: flex;
  flex-direction: column;

  .suggestion-header {
    margin-bottom: 20px;
    h4 { margin: 0 0 4px 0; font-size: 16px; }
    .suggestion-hint { font-size: 13px; color: var(--el-text-color-secondary); margin: 0; }
  }

  .suggestion-list {
    flex: 1;
    overflow-y: auto;

    .suggested-note-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px;
      border: 1px solid var(--el-border-color-lighter);
      border-radius: 8px;
      margin-bottom: 10px;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        border-color: var(--el-color-primary);
        background-color: var(--el-color-primary-light-9);
        transform: translateX(4px);
      }

      .note-info {
        flex: 1;
        .note-title { font-weight: 500; display: block; margin-bottom: 6px; }
        .note-tags { display: flex; gap: 4px; flex-wrap: wrap; }
      }

      .el-icon { color: var(--el-text-color-placeholder); }
    }
  }

  .suggestion-actions {
    display: flex;
    justify-content: center;
    padding-top: 12px;
  }
}

.conversation-sidebar {
  width: 180px;
  min-width: 180px;
  border-right: 1px solid var(--el-border-color);
  padding-right: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;

  .conversation-list {
    flex: 1;
    overflow-y: auto;
  }

  .conversation-item {
    padding: 8px 10px;
    border-radius: 6px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    font-size: 13px;
    transition: background 0.2s;

    &:hover { background: var(--el-fill-color-light); }
    &.active { background: var(--el-color-primary-light-9); color: var(--el-color-primary); }

    .conv-title {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex: 1;
    }
    .conv-delete { opacity: 0; transition: opacity 0.2s; color: var(--el-text-color-secondary); }
    &:hover .conv-delete { opacity: 1; }
  }
}

.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;

  .provider-section { margin-bottom: 8px; }

  .context-info-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 8px;
    padding: 6px 10px;
    background: var(--el-fill-color-light);
    border-radius: 6px;
    font-size: 12px;
    .context-stat { color: var(--el-text-color-secondary); }
  }

  .quick-actions {
    display: flex;
    gap: 8px;
    margin-bottom: 12px;
    flex-wrap: wrap;
  }

  .chat-area {
    flex: 1;
    overflow-y: auto;
    border: 1px solid var(--el-border-color);
    border-radius: 8px;
    padding: 16px;
    margin-bottom: 12px;
    background-color: var(--el-bg-color-page);
    min-height: 200px;

    .chat-messages {
      .message {
        margin-bottom: 16px;
        &:last-child { margin-bottom: 0; }
        .message-content {
          display: flex; flex-direction: column; gap: 4px;
          .message-role { font-size: 12px; color: var(--el-text-color-secondary); }
          .message-text {
            padding: 10px 14px; border-radius: 8px; line-height: 1.6;
            white-space: pre-wrap; word-break: break-word;
          }
          .cursor { display: inline-block; animation: blink 1s infinite; }
        }
        &.user .message-text { background-color: var(--el-color-primary-light-9); margin-left: auto; max-width: 80%; }
        &.assistant .message-text { background-color: var(--ai-purple-light, #EDE9FE); margin-right: auto; max-width: 80%; }
        &.assistant.streaming .message-text { background-color: #F5F3FF; }
      }
    }
  }

  .input-area {
    .input-actions {
      display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px;
    }

    :deep(.el-textarea__inner) {
      border-radius: var(--radius-md);
      border-color: var(--border);
      transition: border-color 0.2s, box-shadow 0.2s;

      &:hover {
        border-color: var(--brand-primary);
      }

      &:focus {
        border-color: var(--ai-purple, #8B5CF6);
        box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.12);
      }

      &::placeholder {
        color: var(--text-placeholder);
      }
    }
  }
}

.context-menu {
  position: fixed;
  z-index: 9999;
  background: var(--el-bg-color-overlay);
  border: 1px solid var(--el-border-color);
  border-radius: 6px;
  padding: 4px 0;
  box-shadow: var(--el-box-shadow-light);
  .context-menu-item {
    padding: 6px 16px;
    cursor: pointer;
    font-size: 13px;
    &:hover { background: var(--el-fill-color-light); }
    &.danger { color: var(--el-color-danger); }
  }
}

@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

/* 可折叠的文档侧栏，窄屏使用覆盖式面板。 */
.assistant-backdrop { display: none; }
.assistant-panel {
  flex: 0 0 clamp(320px, 27vw, 400px); min-width: 0; min-height: 0;
  display: flex; flex-direction: column; background: var(--bg-card);
  border-left: 1px solid var(--el-border-color-light);
  padding: 0 16px 16px; overflow: hidden;
  .assistant-header { min-height: 56px; flex-shrink: 0; border-bottom: 1px solid var(--el-border-color-light);
    .header-title { display: flex; align-items: center; gap: 8px; font-size: 18px; font-weight: 650; color: var(--text-strong); .el-icon { color: var(--brand-primary); } }
  }
  .assistant-content { height: auto; flex: 1; min-height: 0; min-width: 0; }
  .assistant-tabs { min-height: 0; :deep(.el-tabs__header) { margin-bottom: 12px; } :deep(.el-tabs__item) { padding-inline: 10px; font-size: 13px; } }
  .chat-tab-content { flex-direction: column; gap: 8px; }
  .conversation-controls { display: flex; gap: 8px; justify-content: space-between; flex-shrink: 0; }
  .conversation-sidebar { width: auto; min-width: 0; max-height: 180px; flex-shrink: 0; border: 1px solid var(--el-border-color-light); border-radius: 6px; padding: 4px; }
  .main-area { min-height: 0; flex: 1; .context-info-bar { gap: 4px; flex-wrap: wrap; } .quick-actions { gap: 6px; margin-bottom: 8px; :deep(.el-button) { margin-left: 0; } } .chat-area { border: 0; padding: 8px 0; background: var(--bg-card); min-height: 60px; } .message-text { max-width: 100% !important; } .message.assistant .message-text { background: var(--bg-page); } .input-area { flex-shrink: 0; :deep(.el-textarea__inner:focus) { box-shadow: 0 0 0 1px var(--brand-primary) inset; } } }
  .quick-result { background: var(--bg-page); border-radius: 8px; padding: 12px; margin-bottom: 12px; }
  .quick-result-header { display: flex; align-items: center; justify-content: space-between; font-weight: 600; color: var(--text-strong); }
  .quick-result-text { white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.7; margin: 8px 0; }
}
@media (max-width: 1100px) {
  .assistant-backdrop { display: block; position: fixed; inset: 0; z-index: 1100; border: 0; background: var(--bg-overlay); }
  .assistant-panel { position: fixed; z-index: 1101; right: 0; top: 0; bottom: 0; width: min(420px, 100vw); }
}

</style>
