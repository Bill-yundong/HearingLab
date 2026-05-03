'use client';

import { useState } from 'react';
import { HearingPreset, SceneType } from '@/types';
import { SCENE_INFO } from '@/constants';
import {
  Home,
  Utensils,
  TreePine,
  Car,
  Users,
  Music,
  Settings,
  Star,
  Plus,
  Trash2,
  MoreVertical,
  Save,
} from 'lucide-react';

interface PresetSelectorProps {
  presets: HearingPreset[];
  currentPresetId: string | null;
  onSelectPreset: (preset: HearingPreset) => void;
  onSaveCurrent: (name: string, description: string, sceneType: SceneType) => void;
  onDeletePreset: (id: string) => void;
  onSetDefault: (id: string) => void;
  loading?: boolean;
}

const iconMap: Record<string, React.FC<{ className?: string }>> = {
  Home,
  Utensils,
  TreePine,
  Car,
  Users,
  Music,
  Settings,
};

export function PresetSelector({
  presets,
  currentPresetId,
  onSelectPreset,
  onSaveCurrent,
  onDeletePreset,
  onSetDefault,
  loading = false,
}: PresetSelectorProps) {
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetDescription, setNewPresetDescription] = useState('');
  const [newPresetScene, setNewPresetScene] = useState<SceneType>('custom');
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const groupedPresets = presets.reduce((acc, preset) => {
    if (!acc[preset.sceneType]) {
      acc[preset.sceneType] = [];
    }
    acc[preset.sceneType].push(preset);
    return acc;
  }, {} as Record<SceneType, HearingPreset[]>);

  const sceneOrder: SceneType[] = ['quiet', 'restaurant', 'outdoor', 'car', 'meeting', 'music', 'custom'];

  const handleSave = () => {
    if (newPresetName.trim()) {
      onSaveCurrent(
        newPresetName.trim(),
        newPresetDescription.trim(),
        newPresetScene
      );
      setShowSaveModal(false);
      setNewPresetName('');
      setNewPresetDescription('');
      setNewPresetScene('custom');
    }
  };

  const getIconComponent = (iconName: string) => {
    const IconComponent = iconMap[iconName] || Settings;
    return IconComponent;
  };

  return (
    <div className="bg-hearing-card rounded-xl p-6 border border-slate-700">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white">听力预设</h3>
        <button
          onClick={() => setShowSaveModal(true)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-white bg-primary-600 hover:bg-primary-500 rounded-lg transition-colors"
        >
          <Save className="w-4 h-4" />
          保存当前设置
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
        </div>
      ) : (
        <div className="space-y-4">
          {sceneOrder.map((sceneType) => {
            const scenePresets = groupedPresets[sceneType] || [];
            if (scenePresets.length === 0) return null;

            const sceneInfo = SCENE_INFO[sceneType];
            const IconComponent = getIconComponent(sceneInfo.icon);

            return (
              <div key={sceneType}>
                <div className="flex items-center gap-2 mb-2">
                  <IconComponent className="w-4 h-4 text-slate-400" />
                  <span className="text-sm font-medium text-slate-300">{sceneInfo.name}</span>
                  <span className="text-xs text-slate-500">({scenePresets.length})</span>
                </div>
                <div className="space-y-2">
                  {scenePresets.map((preset) => (
                    <div
                      key={preset.id}
                      className={`group relative flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all ${
                        currentPresetId === preset.id
                          ? 'bg-primary-600/20 border border-primary-500'
                          : 'bg-hearing-bg hover:bg-slate-700/50 border border-transparent'
                      }`}
                      onClick={() => onSelectPreset(preset)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-white">
                              {preset.name}
                            </span>
                            {preset.isDefault && (
                              <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                            )}
                          </div>
                          {preset.description && (
                            <span className="text-xs text-slate-400">{preset.description}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {currentPresetId === preset.id && (
                          <div className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />
                        )}

                        <div className="relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenuId(activeMenuId === preset.id ? null : preset.id);
                            }}
                            className="p-1.5 rounded hover:bg-slate-600 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <MoreVertical className="w-4 h-4 text-slate-400" />
                          </button>

                          {activeMenuId === preset.id && (
                            <div className="absolute right-0 top-full mt-1 bg-slate-800 border border-slate-600 rounded-lg shadow-xl z-10 min-w-32">
                              {!preset.isDefault && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSetDefault(preset.id);
                                    setActiveMenuId(null);
                                  }}
                                  className="w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 flex items-center gap-2 rounded-t-lg"
                                >
                                  <Star className="w-4 h-4" />
                                  设为默认
                                </button>
                              )}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeletePreset(preset.id);
                                  setActiveMenuId(null);
                                }}
                                className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-slate-700 flex items-center gap-2 rounded-b-lg"
                              >
                                <Trash2 className="w-4 h-4" />
                                删除
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showSaveModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 border border-slate-600 rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-white mb-4">保存为新预设</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-300 mb-1">预设名称 *</label>
                <input
                  type="text"
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  placeholder="输入预设名称"
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-1">描述</label>
                <textarea
                  value={newPresetDescription}
                  onChange={(e) => setNewPresetDescription(e.target.value)}
                  placeholder="输入描述（可选）"
                  rows={2}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-primary-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-1">场景类型</label>
                <select
                  value={newPresetScene}
                  onChange={(e) => setNewPresetScene(e.target.value as SceneType)}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-primary-500"
                >
                  {sceneOrder.map((sceneType) => (
                    <option key={sceneType} value={sceneType}>
                      {SCENE_INFO[sceneType].name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowSaveModal(false)}
                className="px-4 py-2 text-sm text-slate-300 hover:text-white bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSave}
                disabled={!newPresetName.trim()}
                className="px-4 py-2 text-sm text-white bg-primary-600 hover:bg-primary-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
