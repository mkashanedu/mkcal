/**
 * My Library — built-in reference documents + user bookmarks.
 *
 * Honest platform note (also shown in-app): the web build cannot store
 * arbitrary local files. The built-in JCI document is an EXTERNAL link
 * (needs internet; does not ship with the app or work offline) and
 * bookmarks (name + URL) are saved on-device.
 */
import React, { useEffect, useState } from "react";
import { Linking, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { CCard, CInput, CRef, CTitle, palette, useTs } from "@/components/cardiac/CardiacUI";
import { BUILT_IN_DOCS, isDuplicateBookmark, isValidBookmarkUrl, loadBookmarks, newBookmarkId, saveBookmarks, type LibraryBookmark } from "@/lib/library";

const ACCENT = "#64748B";

export function LibraryTool({ isDark }: { isDark: boolean }) {
  const ts = useTs();
  const p = palette(isDark);
  const [bookmarks, setBookmarks] = useState<LibraryBookmark[]>([]);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    void loadBookmarks().then(setBookmarks);
  }, []);

  const openUrl = (url: string) => {
    void Linking.openURL(url).catch(() => {
      setMsg(`Could not open this link — check your internet connection, or copy it manually: ${url}`);
    });
  };

  const add = async () => {
    if (!name.trim()) { setMsg("Give the document a name first."); return; }
    if (!isValidBookmarkUrl(url)) { setMsg("Enter a full web address starting with https://"); return; }
    if (isDuplicateBookmark(bookmarks, url)) { setMsg("That web address is already in your bookmarks."); return; }
    const next = [
      { id: newBookmarkId(), name: name.trim(), url: url.trim(), ts: Date.now() },
      ...bookmarks,
    ];
    setBookmarks(next);
    await saveBookmarks(next);
    setName("");
    setUrl("");
    setMsg("Bookmark saved on this device.");
  };

  const remove = async (id: string) => {
    const next = bookmarks.filter((b) => b.id !== id);
    setBookmarks(next);
    await saveBookmarks(next);
  };

  const docUrl = (path: string) => {
    if (/^https?:\/\//i.test(path)) return path;
    const g: any = globalThis as any;
    const origin: string | undefined = g?.location?.origin;
    return origin ? `${origin}/${path}` : `/${path}`;
  };

  return (
    <View style={{ gap: 12 }}>
      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>Built-in Documents</CTitle>
        <View style={{ gap: 8 }}>
          {BUILT_IN_DOCS.map((d) => (
            <TouchableOpacity
              key={d.path}
              onPress={() => openUrl(docUrl(d.path))}
              activeOpacity={0.75}
              style={{ borderWidth: 1.5, borderColor: p.border, borderRadius: 12, backgroundColor: p.chipBg, padding: 12, flexDirection: "row", gap: 10, alignItems: "center" }}
            >
              <Feather name="file-text" size={20} color={ACCENT} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: p.tp }}>{d.title}</Text>
                <Text style={{ fontSize: Math.round(12 * ts), color: p.tm, marginTop: 2 }}>{d.subtitle}</Text>
              </View>
              <Feather name="external-link" size={17} color={p.tm} />
            </TouchableOpacity>
          ))}
        </View>
      </CCard>

      <CCard isDark={isDark}>
        <CTitle isDark={isDark} color={ACCENT}>My Bookmarks</CTitle>
        <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm, lineHeight: Math.round(17 * ts), marginBottom: 10 }}>
          Save a document by name + web address. Bookmarks are stored on this device and open in your browser.
          Note: files from your phone cannot be stored inside the web app — link them from a drive or web address instead.
        </Text>
        <View style={{ gap: 8 }}>
          <CInput isDark={isDark} value={name} onChange={setName} placeholder="Document name" keyboard="default" />
          <CInput isDark={isDark} value={url} onChange={setUrl} placeholder="https://…" keyboard="default" />
          <TouchableOpacity
            onPress={() => void add()}
            activeOpacity={0.8}
            style={{ backgroundColor: ACCENT, borderRadius: 12, paddingVertical: 12, alignItems: "center" }}
          >
            <Text style={{ color: "#FFF", fontWeight: "800", fontSize: Math.round(14 * ts) }}>Add Bookmark</Text>
          </TouchableOpacity>
          {msg ? (
            <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm }}>{msg}</Text>
          ) : null}
        </View>
        <View style={{ gap: 8, marginTop: 12 }}>
          {bookmarks.length === 0 ? (
            <Text style={{ fontSize: Math.round(12.5 * ts), color: p.tm }}>No bookmarks yet.</Text>
          ) : (
            bookmarks.map((b) => (
              <View
                key={b.id}
                style={{ borderWidth: 1.5, borderColor: p.border, borderRadius: 12, backgroundColor: p.chipBg, padding: 12, flexDirection: "row", gap: 10, alignItems: "center" }}
              >
                <TouchableOpacity onPress={() => openUrl(b.url)} activeOpacity={0.75} style={{ flex: 1 }}>
                  <Text style={{ fontSize: Math.round(14 * ts), fontWeight: "800", color: p.tp }}>{b.name}</Text>
                  <Text style={{ fontSize: Math.round(11.5 * ts), color: p.tm, marginTop: 1 }} numberOfLines={1}>{b.url}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => void remove(b.id)} activeOpacity={0.75} style={{ padding: 6 }}>
                  <Feather name="trash-2" size={17} color="#DC2626" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
        <View style={{ marginTop: 10 }}>
          <CRef isDark={isDark}>Bookmarks never leave this device. The built-in JCI document is an external link — it needs an internet connection and does not work offline.</CRef>
        </View>
      </CCard>
    </View>
  );
}
