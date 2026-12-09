/**
 * My Notes — personal notes on this device only (lib/notesStore.ts):
 * create / edit / delete / search, with a per-note share. Nothing is
 * uploaded; a note leaves the device only if the user shares it.
 */
import React, { useEffect, useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CInput, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { deleteNote, loadNotes, newNoteId, saveNote, searchNotes, type MyNote } from "@/lib/notesStore";
import { shareText } from "@/lib/shareText";

const ACCENT = "#DB2777";

export function MyNotesTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [notes, setNotes] = useState<MyNote[]>([]);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<MyNote | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [feedback, setFeedback] = useState("");

  const refresh = () => { void loadNotes().then(setNotes); };
  useEffect(refresh, []);

  const openEditor = (note: MyNote | null) => {
    setEditing(note ?? { id: newNoteId(), title: "", body: "", updatedAt: Date.now() });
    setDraftTitle(note?.title ?? "");
    setDraftBody(note?.body ?? "");
    setFeedback("");
  };

  const save = async () => {
    if (!editing) return;
    if (!draftTitle.trim() && !draftBody.trim()) {
      setFeedback("An empty note is not saved — write something first.");
      return;
    }
    await saveNote({ ...editing, title: draftTitle.trim() || "Note", body: draftBody, updatedAt: Date.now() });
    setEditing(null);
    refresh();
  };

  const remove = async () => {
    if (!editing) return;
    await deleteNote(editing.id);
    setEditing(null);
    refresh();
  };

  const share = async (note: MyNote) => {
    const outcome = await shareText(`${note.title}\n\n${note.body}`);
    setFeedback(outcome === "copied" ? "Copied ✓" : outcome === "shared" ? "Shared ✓" : "Sharing failed.");
  };

  if (editing) {
    return (
      <View style={{ gap: 12 }}>
        <CCard isDark={isDark}>
          <CTitle isDark={isDark} color={ACCENT}>{notes.some((n) => n.id === editing.id) ? "Note badlein" : "Naya note"}</CTitle>
          <CInput isDark={isDark} value={draftTitle} onChange={setDraftTitle} placeholder="Title" keyboard="default" />
          <TextInput
            value={draftBody}
            onChangeText={setDraftBody}
            placeholder="Write the note here…"
            placeholderTextColor={p.tm}
            multiline
            style={{
              minHeight: 160, textAlignVertical: "top", color: p.tp, backgroundColor: p.inputBg,
              borderColor: p.border, borderWidth: 1, borderRadius: 10, padding: 12, marginTop: 10,
              fontSize: Math.round(14 * ts), lineHeight: Math.round(20 * ts),
            }}
          />
          <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
            <TouchableOpacity onPress={save} activeOpacity={0.8} style={{ flex: 1, backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 12, alignItems: "center" }}>
              <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => void share({ ...editing, title: draftTitle, body: draftBody })} activeOpacity={0.8} style={{ borderColor: p.border, borderWidth: 1.5, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, alignItems: "center" }}>
              <Text style={{ color: p.tp, fontWeight: "800", fontSize: Math.round(14 * ts) }}>Share</Text>
            </TouchableOpacity>
            {notes.some((n) => n.id === editing.id) && (
              <TouchableOpacity onPress={remove} activeOpacity={0.8} style={{ borderColor: "#DC2626", borderWidth: 1.5, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, alignItems: "center" }}>
                <Text style={{ color: "#DC2626", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Delete</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity onPress={() => setEditing(null)} activeOpacity={0.8} style={{ paddingVertical: 10, alignItems: "center" }}>
            <Text style={{ color: p.tm, fontWeight: "700", fontSize: Math.round(13 * ts) }}>← Notes par wapas</Text>
          </TouchableOpacity>
          {feedback ? <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, textAlign: "center" }}>{feedback}</Text> : null}
        </CCard>
      </View>
    );
  }

  const visible = searchNotes(notes, query);

  return (
    <View style={{ gap: 12 }}>
      <CCard isDark={isDark}>
        <CInput isDark={isDark} value={query} onChange={setQuery} placeholder="Search notes…" keyboard="default" />
        <TouchableOpacity
          onPress={() => openEditor(null)}
          activeOpacity={0.8}
          style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 12 }}
        >
          <Feather name="plus" size={16} color="#FFF" />
          <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Naya Note</Text>
        </TouchableOpacity>
      </CCard>

      {visible.length === 0 ? (
        <CCard isDark={isDark}>
          <Text style={{ fontSize: Math.round(13 * ts), color: p.tm }}>
            {notes.length === 0 ? "No notes yet — create your first note." : "No note matched this search."}
          </Text>
        </CCard>
      ) : (
        visible.map((n) => (
          <TouchableOpacity key={n.id} onPress={() => openEditor(n)} activeOpacity={0.8}>
            <CCard isDark={isDark}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontSize: Math.round(14.5 * ts), fontWeight: "800", color: p.tp, flex: 1 }}>{n.title}</Text>
                <Text style={{ fontSize: Math.round(11 * ts), color: p.tm }}>{new Date(n.updatedAt).toLocaleDateString()}</Text>
              </View>
              {n.body ? (
                <Text numberOfLines={2} style={{ fontSize: Math.round(12.5 * ts), color: p.tm, marginTop: 4, lineHeight: Math.round(18 * ts) }}>
                  {n.body}
                </Text>
              ) : null}
            </CCard>
          </TouchableOpacity>
        ))
      )}
      {feedback ? <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, textAlign: "center" }}>{feedback}</Text> : null}
      <CRef isDark={isDark}>Notes stay only on this device — they are not uploaded anywhere.</CRef>
    </View>
  );
}
