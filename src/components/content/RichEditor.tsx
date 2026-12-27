import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Bold, Italic, Link2, List, ListOrdered, Check } from 'lucide-react';
import { safeLink } from '../../content/content'

/** Titres, gras, italique, listes et liens : ce que le serveur conserve. */
export default function RichEditor({
  html,
  label,
  readOnly,
  onChange,
}: {
  html: string
  label: string
  readOnly: boolean
  onChange: (html: string) => void
}) {
  // Le serveur et l'éditeur n'écrivent pas le même HTML : on compare avec ce que l'éditeur a chargé
  const [given] = useState(html)
  const loaded = useRef('')
  const [link, setLink] = useState<string | null>(null)
  const [refused, setRefused] = useState(false)
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, isAllowedUri: (url) => safeLink(url) === url },
        trailingNode: false, // sinon un simple toucher modifie le texte
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        underline: false,
      }),
    ],
    content: html,
    editorProps: {
      attributes: { class: 'legal-prose rich-editor', role: 'textbox', 'aria-multiline': 'true', 'aria-label': label },
    },
    onCreate: ({ editor }) => {
      loaded.current = editor.getHTML()
    },
    onUpdate: ({ editor }) => {
      const next = editor.getHTML()
      onChange(next === loaded.current ? given : editor.isEmpty ? '' : next)
    },
    shouldRerenderOnTransaction: true, // l'état des boutons suit le curseur
  })
  // Rien ne doit être tapé pendant l'envoi : ce serait perdu
  useEffect(() => {
    editor?.setEditable(!readOnly, false)
  }, [editor, readOnly])

  if (!editor) return null

  const chain = () => editor.chain().focus()
  const tools = [
    { name: 'Titre', text: 'Titre', on: editor.isActive('heading', { level: 2 }), run: () => chain().toggleHeading({ level: 2 }).run() },
    { name: 'Sous-titre', text: 'Sous-titre', on: editor.isActive('heading', { level: 3 }), run: () => chain().toggleHeading({ level: 3 }).run() },
    { name: 'Gras', icon: Bold, on: editor.isActive('bold'), run: () => chain().toggleBold().run() },
    { name: 'Italique', icon: Italic, on: editor.isActive('italic'), run: () => chain().toggleItalic().run() },
    { name: 'Liste à puces', icon: List, on: editor.isActive('bulletList'), run: () => chain().toggleBulletList().run() },
    { name: 'Liste numérotée', icon: ListOrdered, on: editor.isActive('orderedList'), run: () => chain().toggleOrderedList().run() },
    {
      name: 'Lien',
      icon: Link2,
      on: editor.isActive('link'),
      run: () => {
        setRefused(false)
        setLink(link === null ? (editor.getAttributes('link').href ?? '') : null)
      },
    },
  ]

  const applyLink = () => {
    if (!link?.trim()) {
      chain().extendMarkRange('link').unsetLink().run()
      return setLink(null)
    }
    const href = safeLink(link)
    if (!href) return setRefused(true)
    if (editor.state.selection.empty && !editor.isActive('link')) {
      chain().insertContent({ type: 'text', text: link.trim(), marks: [{ type: 'link', attrs: { href } }] }).run()
    } else {
      chain().extendMarkRange('link').setLink({ href }).run()
    }
    setLink(null)
  }

  return (
    <div className="rounded-lg border border-sand-300 bg-white">
      <div className="sticky -top-4 z-10 flex flex-wrap gap-1 rounded-t-lg border-b border-sand-200 bg-white p-1" role="toolbar" aria-label="Mise en forme">
        {tools.map(({ name, text, icon: Icon, on, run }) => (
          <button
            key={name}
            type="button"
            title={name}
            aria-label={name}
            aria-pressed={on}
            // Garder la sélection dans le texte
            onMouseDown={(e) => e.preventDefault()}
            onClick={run}
            className={`flex min-h-11 min-w-11 items-center justify-center rounded-lg px-2 text-sm font-semibold ${
              on ? 'bg-ocean-600 text-sand-50' : 'text-ink'
            }`}
          >
            {Icon ? <Icon className="h-5 w-5" aria-hidden="true" /> : text}
          </button>
        ))}
      </div>
      {link !== null && (
        <div className="space-y-2 border-b border-sand-200 p-2">
          <label className="field-label">
            Adresse du lien (vide pour l’enlever)
            <input
              className="admin-field mt-1"
              type="url"
              value={link}
              autoFocus
              onChange={(e) => setLink(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applyLink()}
            />
          </label>
          {refused && <p role="alert" className="text-sm text-terracotta-600">Adresse non reconnue : un site, un e-mail ou un numéro « tel: ».</p>}
          <button type="button" onClick={applyLink} className="min-h-11 rounded-lg border border-ocean-600 px-4 text-sm font-medium text-ocean-700">
            <Check className="mr-1.5 inline h-4 w-4 shrink-0 align-[-0.15em]" aria-hidden="true" />
            Appliquer le lien
          </button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  )
}
