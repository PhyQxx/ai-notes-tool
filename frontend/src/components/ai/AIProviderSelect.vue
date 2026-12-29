<template>
  <div class="ai-provider-select">
    <el-select v-model="selectedProvider" placeholder="选择模型服务" size="default" @change="handleProviderChange" aria-label="模型服务">
      <el-option v-for="provider in providers" :key="provider.name" :value="provider.name" :label="provider.displayName || provider.name" />
    </el-select>

    <el-select
      v-model="selectedModel"
      placeholder="选择或输入模型名称"
      size="default"
      filterable
      allow-create
      default-first-option
      aria-label="模型名称"
      @change="handleModelChange"
    >
      <el-option
        v-for="model in currentModels"
        :key="model"
        :label="getModelDisplayName(model)"
        :value="model"
      />
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useAIStore } from '@/stores/ai';
import type { AIProviderInfo } from '@/types';

const props = defineProps<{
  provider?: string;
  model?: string;
}>();

const emit = defineEmits<{
  'update:provider': [value: string];
  'update:model': [value: string];
}>();

const aiStore = useAIStore();

// 模型名称映射
const MODEL_DISPLAY_NAMES: Record<string, string> = {
  'deepseek-chat': 'DeepSeek Chat',
  'deepseek-coder': 'DeepSeek Coder',
  'deepseek-reasoner': 'DeepSeek R1 (推理)',
  'glm-4': 'GLM-4',
  'glm-4-flash': 'GLM-4 Flash',
  'glm-3-turbo': 'GLM-3 Turbo',
  'MiniMax-M2.7': 'MiniMax M2.7',
  'gpt-4': 'GPT-4',
  'gpt-3.5-turbo': 'GPT-3.5',
};

const getModelDisplayName = (model: string): string => {
  return MODEL_DISPLAY_NAMES[model] || model;
};

const providers = ref<AIProviderInfo[]>([
  {
    name: 'deepseek',
    displayName: 'DeepSeek',
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-coder', 'deepseek-reasoner']
  },
  {
    name: 'glm',
    displayName: 'GLM',
    defaultModel: 'glm-4',
    models: ['glm-4', 'glm-4-flash', 'glm-3-turbo']
  },
  {
    name: 'minimax',
    displayName: 'MiniMax',
    defaultModel: 'MiniMax-M2.7',
    models: ['MiniMax-M2.7']
  }
]);

const selectedProvider = ref(props.provider || 'deepseek');
const selectedModel = ref(props.model || 'deepseek-chat');

const currentModels = computed(() => {
  const provider = providers.value.find(p => p.name === selectedProvider.value);
  return provider?.models || [];
});

const handleProviderChange = (value: string) => {
  // 切换提供商时，选择该提供商的第一个模型
  const provider = providers.value.find(p => p.name === value);
  if (provider && provider.models.length > 0) {
    selectedModel.value = provider.models[0];
  }
  emit('update:provider', value);
  emit('update:model', selectedModel.value);
};

const handleModelChange = (value: string) => {
  emit('update:model', value);
};

// 监听props变化
watch(() => props.provider, (val) => {
  if (val) selectedProvider.value = val;
});

watch(() => props.model, (val) => {
  if (val) selectedModel.value = val;
});

onMounted(async () => {
  try {
    await aiStore.fetchProviders();
    if (aiStore.providers.length > 0) {
      providers.value = aiStore.providers;
    }
  } catch (error) {
    console.error('获取AI提供商失败:', error);
  }
});
</script>

<style scoped lang="scss">
.ai-provider-select { width: 100%; display: grid; grid-template-columns: minmax(88px, 0.85fr) minmax(120px, 1.15fr); gap: 8px; }
.ai-provider-select :deep(.el-select) { width: 100%; min-width: 0; }
@media (max-width: 420px) { .ai-provider-select { grid-template-columns: 1fr; } }
</style>
