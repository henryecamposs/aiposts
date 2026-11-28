# Fecha y hora: 2026-11-28 06:45:00-04:00
"""
Módulo para generar reglas automáticas mailFilters.xml de Gmail listas para importar en la web UI.
"""
import os
import sys
from xml.sax.saxutils import escape


def generate_filter_xml(filters, output_file, user_name="Usuario", user_email=""):
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:apps="http://schemas.google.com/apps/2006">',
        '  <title>Mail Filters</title>',
        f'  <id>tag:mail.google.com,2008:filters:{user_email or "maintenance"}</id>',
        '  <updated>2026-11-28T06:45:00-04:00</updated>',
        f'  <author><name>{escape(user_name)}</name><email>{escape(user_email)}</email></author>',
    ]

    for f in filters:
        lines.append('  <entry>')
        lines.append('    <category term="filter"></category>')
        lines.append(f'    <title>{escape(f.get("title", "Filtro"))}</title>')
        lines.append('    <content></content>')
        for key in ("from", "to", "subject", "hasTheWord", "doesNotHaveTheWord"):
            if f.get(key):
                lines.append(f'    <apps:property name="{key}" value="{escape(f[key])}"/>')
        if f.get("label"):
            lines.append(f'    <apps:property name="label" value="{escape(f["label"])}"/>')
        lines.append(f'    <apps:property name="shouldArchive" value="{"true" if f.get("archive") else "false"}"/>')
        if f.get("neverSpam"):
            lines.append('    <apps:property name="shouldNeverSpam" value="true"/>')
        if f.get("markAsRead"):
            lines.append('    <apps:property name="shouldMarkAsRead" value="true"/>')
        if f.get("trash"):
            lines.append('    <apps:property name="shouldTrash" value="true"/>')
        lines.append('  </entry>')

    lines.append('</feed>')
    with open(output_file, "w", encoding="utf-8") as fp:
        fp.write("\n".join(lines) + "\n")
    print(f"Generado {output_file} con {len(filters)} reglas de filtrado.")


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "mailFilters.xml"
    generate_filter_xml([], out)
