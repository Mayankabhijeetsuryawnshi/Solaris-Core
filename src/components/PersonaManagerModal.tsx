/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { UserCheck, Brain, Plus, Check, Trash2, BookOpen, Cpu, Sparkles, X } from "lucide-react";
import { CustomPersona } from "../types";

interface PersonaManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  activePersona: CustomPersona;
  onSelectPersona: (persona: CustomPersona) => void;
}

export default function PersonaManagerModal({
  isOpen,
  onClose,
  activePersona,
  onSelectPersona
}: PersonaManagerModalProps) {
  const [personas, setPersonas] = useState<CustomPersona[]>([
    {
      id: "p-custom-1",
      name: "Technical Advisor",
      role: "Engineering & Architecture Specialist",
      icon: "Brain",
      systemDirective: "Provide direct, rigorous technical explanations with code and mathematical proofs where applicable.",
      memoryTraits: [],
      preferredExplanationStyle: "code_first"
    }
  ]);

  const [newPersonaName, setNewPersonaName] = useState("");
  const [newPersonaRole, setNewPersonaRole] = useState("");
  const [newDirective, setNewDirective] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [newMemory, setNewMemory] = useState("");

  if (!isOpen) return null;

  const handleCreatePersona = () => {
    if (!newPersonaName.trim()) return;
    const created: CustomPersona = {
      id: `p-${Date.now()}`,
      name: newPersonaName.trim(),
      role: newPersonaRole.trim() || "Custom AI Assistant",
      icon: "Brain",
      systemDirective: newDirective.trim() || "Provide direct, clear responses.",
      memoryTraits: [],
      preferredExplanationStyle: "step_by_step"
    };
    setPersonas(prev => [...prev, created]);
    onSelectPersona(created);
    setNewPersonaName("");
    setNewPersonaRole("");
    setNewDirective("");
    setIsCreating(false);
  };

  const activePersonaId = activePersona?.id || personas[0]?.id;

  const handleAddMemoryTrait = () => {
    if (!newMemory.trim() || !activePersonaId) return;
    setPersonas(prev => prev.map(p => {
      if (p.id === activePersonaId) {
        return {
          ...p,
          memoryTraits: [...p.memoryTraits, newMemory.trim()]
        };
      }
      return p;
    }));
    setNewMemory("");
  };

  const currentPersonaInState = personas.find(p => p.id === activePersonaId) || personas[0];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl relative text-slate-100">
        
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Custom Personas with Student Memory</h3>
              <p className="text-xs text-slate-400">Personalized tutor AI that adapts to your learning style & deadlines</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Persona Selector Grid */}
        <div className="my-4 grid grid-cols-3 gap-3">
          {personas.map(p => {
            const isSelected = p.id === activePersonaId;
            return (
              <div
                key={p.id}
                onClick={() => onSelectPersona(p)}
                className={`p-3 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? "bg-slate-950 border-emerald-500/70 ring-1 ring-emerald-500/40 shadow-lg shadow-emerald-500/10"
                    : "bg-slate-950/60 border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs text-slate-100">{p.name}</span>
                  {isSelected && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                </div>
                <p className="text-[10px] text-slate-400 line-clamp-2 leading-tight">{p.role}</p>
              </div>
            );
          })}
        </div>

        {/* Active Persona Memory & Directive Inspector */}
        <div className="flex-grow bg-slate-950 border border-slate-800 rounded-xl p-4 overflow-y-auto space-y-4 text-xs scrollbar-thin">
          <div>
            <h4 className="font-bold text-slate-200 flex items-center gap-1.5 text-xs mb-1.5">
              <Sparkles className="w-4 h-4 text-emerald-400" /> Active System Directive:
            </h4>
            <p className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 font-sans text-xs leading-relaxed">
              {currentPersonaInState?.systemDirective || "Default response directive."}
            </p>
          </div>

          <div>
            <h4 className="font-bold text-slate-200 flex items-center gap-1.5 text-xs mb-1.5">
              <Brain className="w-4 h-4 text-indigo-400" /> Learner Memory Bank ({(currentPersonaInState?.memoryTraits || []).length} Memory Traits):
            </h4>
            <div className="space-y-1.5 mb-2">
              {(currentPersonaInState?.memoryTraits || []).length === 0 ? (
                <div className="p-2.5 text-slate-500 text-xs text-center border border-dashed border-slate-800 rounded-lg">
                  No memory traits stored yet. Add custom learner traits below.
                </div>
              ) : (
                currentPersonaInState.memoryTraits.map((trait, idx) => (
                  <div key={idx} className="p-2 bg-indigo-950/30 border border-indigo-500/20 rounded-lg text-indigo-200 text-xs flex items-center justify-between">
                    <span>• {trait}</span>
                    <span className="text-[9px] text-indigo-400 font-mono">Persistent</span>
                  </div>
                ))
              )}
            </div>

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={newMemory}
                onChange={e => setNewMemory(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAddMemoryTrait()}
                placeholder="Teach persona a new memory trait (e.g. 'Struggles with DAC signal noise')..."
                className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                onClick={handleAddMemoryTrait}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Memorize
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl text-xs transition-all shadow-md shadow-emerald-500/20"
          >
            Apply Active Persona
          </button>
        </div>

      </div>
    </div>
  );
}
