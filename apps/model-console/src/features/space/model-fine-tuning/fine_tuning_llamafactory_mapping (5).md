# 微调模块与 LLaMA-Factory 参数映射说明

## 目的

本文档用于梳理当前微调模块、前端创建微调任务页面与 LLaMA-Factory 训练参数之间的映射关系。

当前目标是先明确参数设计与接入方式，不涉及代码修改。

## 当前后端现状

当前微调接口实际接收的核心字段只有：

- `taskId`
- `modelId`
- `datasetFileIds`
- `paramConfig`

其中：

- `modelId` 由后端解析为基础模型路径
- `datasetFileIds` 当前仅被记录，尚未自动转换为 LLaMA-Factory 所需的 `dataset_dir`、`dataset`、`dataset_info.json`
- `paramConfig` 会被直接转成 `llamafactory train` 的 CLI 参数

这意味着当前后端还不是“按训练类型建模”的实现，而是“前端负责把训练类型和训练参数翻译为 LLaMA-Factory 参数”的实现。

## 关键结论

创建微调任务页面中的“训练类型”不能直接映射成单一字段，需要拆成两层：

- `stage`
- `finetuning_type`

其中：

- `stage` 表示训练阶段
- `finetuning_type` 表示训练方式

对于 RL，还必须继续拆分子类型，不能只保留一个笼统的“RL”。

## 训练类型映射

### 页面训练类型到 `stage`

- `Post-pretrain` -> `pt`
- `SFT` -> `sft`
- `RL + 奖励模型训练` -> `rm`
- `RL + PPO` -> `ppo`
- `RL + DPO` -> `dpo`
- `RL + KTO` -> `kto`

说明：

- 页面中的 `RL` 不是一个可直接传给 LLaMA-Factory 的值
- 如果页面只有 `RL`，则无法确定最终应该传 `rm`、`ppo`、`dpo` 还是 `kto`

### 页面训练方式到 `finetuning_type`

- `LoRA` -> `lora`
- `Freeze` -> `freeze`
- `Full` -> `full`
- `OFT` -> `oft`

## 页面字段建议

建议前端先维护业务字段，再统一转换为后端请求与 LLaMA-Factory 参数。

建议页面字段与中文展示名如下。

| 业务字段 | 前端页面中文 | 字段类型 | 说明 |
| --- | --- | --- | --- |
| `trainType` | 训练类型 | `string` | 取值建议为 `post_pretrain`、`sft`、`rl` |
| `rlSubType` | RL 子类型 | `string` | 当训练类型为 `RL` 时显示，取值建议为 `rm`、`ppo`、`dpo`、`kto` |
| `finetuningMethod` | 训练方法 / 调优方式 | `string` | 取值建议为 `lora`、`freeze`、`full`、`oft` |
| `modelId` | 基础模型 | `string` (UUID) | 对应页面中的基础模型选择器 |
| `datasetFileIds` | 训练集 | `array[string]` | 对应页面中的训练集文件 |
| `template` | 模板 | `string` | SFT、RM、DPO、KTO、PPO 常用 |
| `learningRate` | 学习率 | `float` | 通用训练参数 |
| `numTrainEpochs` | 训练轮次 | `float` | 通用训练参数 |
| `perDeviceTrainBatchSize` | 批大小 | `int` | 建议页面明确成"每卡批大小"或"训练批大小" |
| `gradientAccumulationSteps` | 梯度累计步数 | `int` | 通用训练参数 |
| `cutoffLen` | 输入序列分词后的最大长度 | `int` | 对应上下文截断长度 |
| `valSize` | 测试占比 / 验证集占比 | `float` | 当前更准确的含义是验证集切分比例 |
| `lrSchedulerType` | 学习率调度器 | `string` | 通用训练参数 |
| `warmupSteps` | Warmup 步数 | `int` | 与 `warmupRatio` 二选一 |
| `warmupRatio` | Warmup 比例 | `float` | 与 `warmupSteps` 二选一 |
| `computeType` | 数值精度 | `string` | 取值建议为 `auto`、`fp16`、`bf16`、`pure_bf16`、`fp32` |
| `loraTarget` | LoRA作用模块 | `string` | LoRA 参数 |
| `loraRank` | LoRA秩 | `int` | LoRA 参数 |
| `loraAlpha` | LoRA缩放系数 | `float` | LoRA 参数 |
| `loraAlphaAuto` | LoRA缩放系数自动关联 | `boolean` | 前端交互参数，勾选后默认按 `loraAlpha = loraRank * 2` 计算 |
| `loraDropout` | LoRA随机丢弃 | `float` | LoRA 参数 |
| `loraplusLrRatio` | LoRA+ 学习率比例 | `float` | LoRA 参数 |
| `additionalTarget` | 附加训练模块 | `string` | LoRA 参数 |
| `useRsLoRA` | 使用 RsLoRA | `boolean` | LoRA 参数 |
| `useDoRA` | 使用 DoRA | `boolean` | LoRA 参数 |
| `freezeTrainableLayers` | 可训练层数 | `int` | Freeze 参数 |
| `freezeTrainableModules` | 可训练模块 | `string` | Freeze 参数 |
| `freezeExtraModules` | 额外训练模块 | `string` | Freeze 参数 |
| `rewardModel` | 奖励模型 | `string` | PPO 参数 |
| `rewardModelType` | 奖励模型类型 | `string` | PPO 参数 |
| `ppoScoreNorm` | PPO 分数归一化 | `boolean` | PPO 参数 |
| `ppoWhitenRewards` | PPO 奖励白化 | `boolean` | PPO 参数 |
| `prefBeta` | 偏好损失 Beta | `float` | DPO/KTO 参数 |
| `prefFtx` | 偏好 SFT 系数 | `float` | DPO/KTO 参数 |
| `prefLoss` | 偏好损失类型 | `string` | DPO/KTO 参数 |
| `trainOnPrompt` | 在 Prompt 上训练 | `boolean` | 仅 SFT 有效 |
| `maskHistory` | 遮罩历史轮次 | `int` | 仅 SFT 有效 |
| `packing` | 序列打包 | `boolean` | `pt` 常用，`sft` 可选 |
| `neatPacking` | Neat Packing | `boolean` | 仅 SFT 有效 |

## 页面字段到请求体的映射

后端请求体建议保持如下结构：

```json
{
  "taskId": "biz-task-001",
  "modelId": "model-1",
  "datasetFileIds": ["dataset/xxx/train.json"],
  "paramConfig": {}
}
```

其中页面字段的映射方式如下。

### 字段对应总表

| 前端页面中文 | 业务字段 | 字段类型 | 后端请求字段 | LLaMA-Factory 参数 |
| --- | --- | --- | --- | --- |
| 任务名称 | `taskId` | `string` | 顶层 `taskId` | 不适用 |
| 基础模型 | `modelId` | `string` | 顶层 `modelId` | 后端解析为 `model_name_or_path` |
| 训练集 | `datasetFileIds` | `array[string]` | 顶层 `datasetFileIds` | 后续需生成 `dataset_dir`、`dataset`、`dataset_info.json` |
| 训练类型 | `trainType` | `string` | `paramConfig` | 映射到 `stage` |
| RL 子类型 | `rlSubType` | `string` | `paramConfig` | 当 `trainType=rl` 时继续映射到 `stage` |
| 训练方法 / 调优方式 | `finetuningMethod` | `string` | `paramConfig` | `finetuning_type` |
| 模板 | `template` | `string` | `paramConfig.template` | `template` |
| 学习率 | `learningRate` | `float` | `paramConfig.learning_rate` | `learning_rate` |
| 训练轮次 | `numTrainEpochs` | `float` | `paramConfig.num_train_epochs` | `num_train_epochs` |
| 批大小 | `perDeviceTrainBatchSize` | `int` | `paramConfig.per_device_train_batch_size` | `per_device_train_batch_size` |
| 梯度累计步数 | `gradientAccumulationSteps` | `int` | `paramConfig.gradient_accumulation_steps` | `gradient_accumulation_steps` |
| 输入序列分词后的最大长度 | `cutoffLen` | `int` | `paramConfig.cutoff_len` | `cutoff_len` |
| 测试占比 / 验证集占比 | `valSize` | `float` | `paramConfig.val_size` | `val_size` |
| 学习率调度器 | `lrSchedulerType` | `string` | `paramConfig.lr_scheduler_type` | `lr_scheduler_type` |
| Warmup 步数 | `warmupSteps` | `int` | `paramConfig.warmup_steps` | `warmup_steps` |
| Warmup 比例 | `warmupRatio` | `float` | `paramConfig.warmup_ratio` | `warmup_ratio` |
| 数值精度 | `computeType` | `string` | `paramConfig` | 映射到 `fp16`、`bf16`、`pure_bf16` |
| LoRA作用模块 | `loraTarget` | `string` | `paramConfig.lora_target` | `lora_target` |
| LoRA秩 | `loraRank` | `int` | `paramConfig.lora_rank` | `lora_rank` |
| LoRA缩放系数 | `loraAlpha` | `float` | `paramConfig.lora_alpha` | `lora_alpha` |
| LoRA缩放系数自动关联 | `loraAlphaAuto` | `boolean` | 不直接透传 | 前端勾选后自动计算 `loraAlpha = loraRank * 2` |
| LoRA随机丢弃 | `loraDropout` | `float` | `paramConfig.lora_dropout` | `lora_dropout` |
| LoRA+ 学习率比例 | `loraplusLrRatio` | `float` | `paramConfig.loraplus_lr_ratio` | `loraplus_lr_ratio` |
| 附加训练模块 | `additionalTarget` | `string` | `paramConfig.additional_target` | `additional_target` |
| 使用 RsLoRA | `useRsLoRA` | `boolean` | `paramConfig.use_rslora` | `use_rslora` |
| 使用 DoRA | `useDoRA` | `boolean` | `paramConfig.use_dora` | `use_dora` |
| 可训练层数 | `freezeTrainableLayers` | `int` | `paramConfig.freeze_trainable_layers` | `freeze_trainable_layers` |
| 可训练模块 | `freezeTrainableModules` | `string` | `paramConfig.freeze_trainable_modules` | `freeze_trainable_modules` |
| 额外训练模块 | `freezeExtraModules` | `string` | `paramConfig.freeze_extra_modules` | `freeze_extra_modules` |
| 奖励模型 | `rewardModel` | `string` | `paramConfig.reward_model` | `reward_model` |
| 奖励模型类型 | `rewardModelType` | `string` | `paramConfig.reward_model_type` | `reward_model_type` |
| PPO 分数归一化 | `ppoScoreNorm` | `boolean` | `paramConfig.ppo_score_norm` | `ppo_score_norm` |
| PPO 奖励白化 | `ppoWhitenRewards` | `boolean` | `paramConfig.ppo_whiten_rewards` | `ppo_whiten_rewards` |
| pref_beta（偏好系数） | `prefBeta` | `float` | `paramConfig.pref_beta` | `pref_beta` |
| pref_ftx（FTX 回退系数） | `prefFtx` | `float` | `paramConfig.pref_ftx` | `pref_ftx` |
| pref_loss（偏好损失函数类型） | `prefLoss` | `string` | `paramConfig.pref_loss` | `pref_loss` |
| 在 Prompt 上训练 | `trainOnPrompt` | `boolean` | `paramConfig.train_on_prompt` | `train_on_prompt` |
| 遮罩历史轮次 | `maskHistory` | `int` | `paramConfig.mask_history` | `mask_history` |
| 序列打包 | `packing` | `boolean` | `paramConfig.packing` | `packing` |
| Neat Packing | `neatPacking` | `boolean` | `paramConfig.neat_packing` | `neat_packing` |

### 训练阶段与训练方式补充说明

- `trainType=post_pretrain` -> `paramConfig.stage=pt`
- `trainType=sft` -> `paramConfig.stage=sft`
- `trainType=rl && rlSubType=rm` -> `paramConfig.stage=rm`
- `trainType=rl && rlSubType=ppo` -> `paramConfig.stage=ppo`
- `trainType=rl && rlSubType=dpo` -> `paramConfig.stage=dpo`
- `trainType=rl && rlSubType=kto` -> `paramConfig.stage=kto`
- `finetuningMethod` -> `paramConfig.finetuning_type`

### 数值精度补充说明

- `computeType=auto` -> 不强制传 `fp16`、`bf16`、`pure_bf16`，由运行环境自动选择
- `computeType=fp16` -> `paramConfig.fp16=true`
- `computeType=bf16` -> `paramConfig.bf16=true`
- `computeType=pure_bf16` -> `paramConfig.pure_bf16=true`
- `computeType=fp32` -> 不传 `fp16`、`bf16`、`pure_bf16`

## 按训练方式的参数映射

### `finetuning_type=lora`

需要使用以下参数：

- `loraTarget` -> `lora_target`
- `loraRank` -> `lora_rank`
- `loraAlpha` -> `lora_alpha`
- `loraDropout` -> `lora_dropout`
- `loraplusLrRatio` -> `loraplus_lr_ratio`
- `additionalTarget` -> `additional_target`
- `useRsLoRA` -> `use_rslora`
- `useDoRA` -> `use_dora`

补充说明：

- 若前端勾选 `loraAlphaAuto=true`，则无需单独输入 `loraAlpha`
- 图片中的文案规则是：`LoRA缩放系数` 默认取 `LoRA秩` 的 2 倍

### `finetuning_type=freeze`

需要使用以下参数：

- `freezeTrainableLayers` -> `freeze_trainable_layers`
- `freezeTrainableModules` -> `freeze_trainable_modules`
- `freezeExtraModules` -> `freeze_extra_modules`

### `finetuning_type=full`

通常不需要 LoRA 或 Freeze 专属参数。

### `finetuning_type=oft`

需要后续结合实际页面与模型支持情况补充专属参数设计。

## 按训练阶段的参数映射

### `stage=pt`

适用于后训练预训练或继续预训练。

建议参数：

- `stage=pt`
- `packing`
- `learning_rate`
- `num_train_epochs`
- `per_device_train_batch_size`
- `gradient_accumulation_steps`
- `cutoff_len`

说明：

- 数据集应更接近连续文本语料
- 一般不使用 `train_on_prompt`

### `stage=sft`

适用于监督微调。

建议参数：

- `stage=sft`
- `template`
- `learning_rate`
- `num_train_epochs`
- `per_device_train_batch_size`
- `gradient_accumulation_steps`
- `cutoff_len`
- `val_size`
- 可选 `train_on_prompt`
- 可选 `mask_history`

说明：

- 数据集应为指令、问答或多轮对话格式

### `stage=rm`

适用于奖励模型训练。

建议参数：

- `stage=rm`
- `template`
- `learning_rate`
- `num_train_epochs`
- `per_device_train_batch_size`
- `gradient_accumulation_steps`
- `cutoff_len`

说明：

- 数据集必须是偏好对格式
- 至少需要 `chosen` 和 `rejected`

### `stage=dpo`

适用于基于偏好数据的直接偏好优化。

建议参数：

- `stage=dpo`
- `template`
- `pref_beta`
- `pref_ftx`
- `pref_loss`
- 其他通用训练参数

说明：

- 数据集必须提供 `chosen` 和 `rejected`

### `stage=kto`

适用于 KTO。

建议参数：

- `stage=kto`
- `template`
- `pref_beta`
- `pref_ftx`
- `pref_loss`
- 其他通用训练参数

说明：

- 数据集必须提供 `kto_tag`

### `stage=ppo`

适用于 PPO 训练。

建议参数：

- `stage=ppo`
- `template`
- `reward_model`
- `reward_model_type`
- `ppo_score_norm`
- `ppo_whiten_rewards`
- `top_k=0`
- `top_p=0.9`
- 其他通用训练参数

说明：

- PPO 训练必须提供 `reward_model`
- PPO 不建议沿用普通 SFT 的 `val_size` 设计

## 页面联动建议

### 当选择 `Post-pretrain`

- 自动设置 `stage=pt`
- 显示通用训练参数
- 隐藏 `reward_model`
- 隐藏 `pref_beta`、`pref_ftx`、`pref_loss`
- 隐藏 `train_on_prompt`、`mask_history`

### 当选择 `SFT`

- 自动设置 `stage=sft`
- 显示 `template`
- 显示 `train_on_prompt`
- 显示 `mask_history`
- 隐藏 `reward_model`
- 隐藏 `pref_beta`、`pref_ftx`、`pref_loss`

### 当选择 `RL`

必须继续选择 RL 子类型：

- `RM`
- `PPO`
- `DPO`
- `KTO`

### 当选择 `RL > RM`

- 设置 `stage=rm`
- 隐藏 `reward_model`
- 隐藏 `train_on_prompt`

### 当选择 `RL > PPO`

- 设置 `stage=ppo`
- 显示 `reward_model`
- 显示 `ppo_score_norm`
- 显示 `ppo_whiten_rewards`
- 隐藏 `val_size`

### 当选择 `RL > DPO`

- 设置 `stage=dpo`
- 显示 `pref_beta`
- 显示 `pref_ftx`
- 显示 `pref_loss`

### 当选择 `RL > KTO`

- 设置 `stage=kto`
- 显示 `pref_beta`
- 显示 `pref_ftx`
- 显示 `pref_loss`

### 当选择 `LoRA`

- 显示 LoRA 参数
- 隐藏 Freeze 参数

### 当选择 `Freeze`

- 显示 Freeze 参数
- 隐藏 LoRA 参数

### 当选择 `Full`

- 隐藏 LoRA 参数
- 隐藏 Freeze 参数

## 请求示例

以下 JSON 示例使用前端业务字段的驼峰 key。

页面提交到后端后，`paramConfig` 中各字段再按上文映射关系转换为 LLaMA-Factory 使用的下划线参数。

### SFT + LoRA

```json
{
  "taskId": "ft-task-001",
  "modelId": "base-model-1",
  "datasetFileIds": ["dataset/xxx/train.json"],
  "paramConfig": {
    "trainType": "sft",
    "finetuningMethod": "lora",
    "template": "qwen",
    "learningRate": 0.0001,
    "numTrainEpochs": 3,
    "perDeviceTrainBatchSize": 4,
    "gradientAccumulationSteps": 8,
    "cutoffLen": 2048,
    "valSize": 0.1,
    "lrSchedulerType": "cosine",
    "warmupSteps": 0,
    "computeType": "bf16",
    "loraRank": 8,
    "loraAlpha": 16,
    "loraDropout": 0.05,
    "loraTarget": "all",
    "outputDir": "output"
  }
}
```

### PPO + LoRA

```json
{
  "taskId": "ft-task-ppo-001",
  "modelId": "base-model-1",
  "datasetFileIds": ["dataset/xxx/ppo.json"],
  "paramConfig": {
    "trainType": "rl",
    "rlSubType": "ppo",
    "finetuningMethod": "lora",
    "template": "qwen",
    "learningRate": 0.00001,
    "numTrainEpochs": 1,
    "perDeviceTrainBatchSize": 1,
    "gradientAccumulationSteps": 8,
    "cutoffLen": 1024,
    "computeType": "bf16",
    "loraRank": 8,
    "loraAlpha": 16,
    "loraDropout": 0.05,
    "rewardModel": "/path/to/reward_model",
    "rewardModelType": "lora",
    "ppoScoreNorm": true,
    "ppoWhitenRewards": false,
    "topK": 0,
    "topP": 0.9,
    "outputDir": "output"
  }
}
```

### DPO

```json
{
  "taskId": "ft-task-dpo-001",
  "modelId": "base-model-1",
  "datasetFileIds": ["dataset/xxx/dpo.json"],
  "paramConfig": {
    "trainType": "rl",
    "rlSubType": "dpo",
    "finetuningMethod": "lora",
    "template": "qwen",
    "learningRate": 0.00005,
    "numTrainEpochs": 3,
    "perDeviceTrainBatchSize": 2,
    "gradientAccumulationSteps": 8,
    "cutoffLen": 2048,
    "computeType": "bf16",
    "loraRank": 8,
    "loraAlpha": 16,
    "loraDropout": 0.05,
    "prefBeta": 0.1,
    "prefFtx": 0.0,
    "prefLoss": "sigmoid",
    "outputDir": "output"
  }
}
```

## 当前风险与待补事项

当前最大的缺口不是训练参数，而是数据集接入。

当前后端虽然接收了 `datasetFileIds`，但尚未补齐以下能力：

- 下载数据集文件到训练工作目录
- 生成 `dataset_dir`
- 生成 `dataset_info.json`
- 生成 `dataset`
- 按 `pt/sft/rm/dpo/kto/ppo` 校验数据集格式

这意味着：

- 即使页面已经正确生成 `paramConfig`
- 即使 `stage` 与 `finetuning_type` 映射正确

任务仍然可能在 LLaMA-Factory 的数据加载阶段失败。

## 建议的推进顺序

建议按以下顺序推进：

1. 先确定页面字段设计与交互联动
2. 再固定页面字段到 `paramConfig` 的转换规则
3. 后端补齐数据集落盘与 `dataset_info.json` 生成
4. 后端按不同 `stage` 增加参数校验
5. 最后再补前端和后端的联调测试
