from __future__ import annotations

import argparse
import unicodedata
from pathlib import Path

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt


DEFAULT_LINES_PER_PAGE = 50
DEFAULT_FONT_NAME = "宋体"
DEFAULT_FONT_SIZE = 10.0
DEFAULT_LINE_NO_FONT = "宋体"
DEFAULT_PAGE_WIDTH_CM = 21.0
DEFAULT_PAGE_HEIGHT_CM = 29.7
DEFAULT_TOP_BOTTOM_MARGIN_CM = 1.0
DEFAULT_LEFT_RIGHT_MARGIN_CM = 1.2
DEFAULT_NUMBER_COL_CM = 1.3
DEFAULT_MAX_BLANK_LINES_PER_PAGE = 5

DEFAULT_INCLUDE_EXTENSIONS = [".html", ".js", ".css", ".json", ".svg"]
DEFAULT_KEEP_PAGES = 60
DEFAULT_EDGE_PAGES = 30
DEFAULT_MAX_PAGES = 70

IGNORE_DIRS = {
    "node_modules",
    ".git",
    ".svn",
    ".hg",
    "dist",
    "build",
    "out",
    "target",
    "bin",
    "obj",
    ".next",
    ".nuxt",
    ".vite",
    ".webpack",
    "__pycache__",
    ".pytest_cache",
    ".tox",
    "coverage",
    ".idea",
    ".vscode",
    ".DS_Store",
    "screenshots",
    ".expo",
    ".expo-shared",
}


FRAMEWORK_EXTENSIONS = {
    "react": {".jsx", ".tsx", ".ts", ".js", ".css", ".json", ".html"},
    "vue": {".vue", ".ts", ".js", ".css", ".json", ".html"},
    "uniapp": {".vue", ".ts", ".js", ".css", ".json", ".html", ".scss", ".sass", ".less"},
    "react-native": {".tsx", ".ts", ".js", ".jsx", ".css", ".json"},
    "miniprogram": {".js", ".ts", ".json", ".wxml", ".wxss", ".css"},
    "taro": {".tsx", ".ts", ".js", ".jsx", ".css", ".scss", ".less", ".json"},
}


def detect_framework(project_dir: Path) -> list[str]:
    detected = []

    package_json = project_dir / "package.json"
    if package_json.exists():
        try:
            import json
            pkg = json.loads(package_json.read_text(encoding="utf-8"))
            deps = {**(pkg.get("dependencies", {})), **(pkg.get("devDependencies", {}))}

            if "react" in deps or "react-dom" in deps:
                detected.append("react")
            if "vue" in deps:
                detected.append("vue")
            if "@dcloudio/uni-app" in deps or "uni-app" in deps:
                detected.append("uniapp")
            if "react-native" in deps:
                detected.append("react-native")
            if "@tarojs/taro" in deps:
                detected.append("taro")
        except Exception:
            pass

    has_vue_files = any(project_dir.rglob("*.vue"))
    if has_vue_files and "vue" not in detected:
        detected.append("vue")

    has_tsx_files = any(project_dir.rglob("*.tsx"))
    if has_tsx_files and "react" not in detected:
        detected.append("react")

    has_wxml_files = any(project_dir.rglob("*.wxml"))
    if has_wxml_files and "miniprogram" not in detected:
        detected.append("miniprogram")

    return detected


def set_run_font(run, ascii_font: str, east_asia_font: str, size_pt: float, bold: bool = False) -> None:
    run.font.name = ascii_font
    run.font.size = Pt(size_pt)
    run.font.bold = bold

    r_pr = run._element.get_or_add_rPr()
    r_fonts = r_pr.rFonts
    if r_fonts is None:
        r_fonts = OxmlElement("w:rFonts")
        r_pr.append(r_fonts)

    r_fonts.set(qn("w:ascii"), ascii_font)
    r_fonts.set(qn("w:hAnsi"), ascii_font)
    r_fonts.set(qn("w:eastAsia"), east_asia_font)


def display_units(text: str, tab_size: int = 4) -> int:
    units = 0
    for ch in text:
        if ch == "\t":
            units += tab_size
        elif unicodedata.east_asian_width(ch) in {"F", "W"}:
            units += 2
        else:
            units += 1
    return units


def split_visual_lines(text: str, max_units: int) -> list[str]:
    if text == "":
        return [""]

    lines: list[str] = []
    remaining = text
    while remaining:
        if display_units(remaining) <= max_units:
            lines.append(remaining)
            break

        current_units = 0
        split_at = 0
        for idx, ch in enumerate(remaining, start=1):
            ch_units = 4 if ch == "\t" else 2 if unicodedata.east_asian_width(ch) in {"F", "W"} else 1
            if current_units + ch_units > max_units:
                break
            current_units += ch_units
            split_at = idx

        if split_at == 0:
            split_at = 1

        lines.append(remaining[:split_at])
        remaining = remaining[split_at:]

    return lines


def expand_code_lines_for_layout(code_lines: list[str], max_units: int) -> list[str]:
    visual_lines: list[str] = []
    for line in code_lines:
        visual_lines.extend(split_visual_lines(line, max_units))
    return visual_lines


def paginate_lines(lines: list[str], lines_per_page: int, max_blank_lines_per_page: int) -> list[list[str]]:
    pages: list[list[str]] = []
    current_page: list[str] = []
    current_blank_count = 0

    for line in lines:
        if len(current_page) == lines_per_page:
            pages.append(current_page)
            current_page = []
            current_blank_count = 0

        is_blank = line == ""
        if is_blank and current_blank_count >= max_blank_lines_per_page:
            continue

        current_page.append(line)
        if is_blank:
            current_blank_count += 1

    if current_page:
        remaining = lines_per_page - len(current_page)
        allowed_padding = max(0, max_blank_lines_per_page - current_blank_count)
        current_page.extend([""] * min(remaining, allowed_padding))
        pages.append(current_page)

    if not pages:
        pages.append([])

    return pages


def configure_page(section, *, top_bottom_margin_cm: float, left_right_margin_cm: float) -> None:
    section.orientation = WD_ORIENT.PORTRAIT
    section.page_width = Cm(DEFAULT_PAGE_WIDTH_CM)
    section.page_height = Cm(DEFAULT_PAGE_HEIGHT_CM)
    section.top_margin = Cm(top_bottom_margin_cm)
    section.bottom_margin = Cm(top_bottom_margin_cm)
    section.left_margin = Cm(left_right_margin_cm)
    section.right_margin = Cm(left_right_margin_cm)
    section.header_distance = Cm(1.27)
    section.footer_distance = Cm(1.27)


def clear_document_content(document: Document) -> None:
    body = document._element.body
    for child in list(body):
        if child.tag != qn("w:sectPr"):
            body.remove(child)


def remove_table_borders(table) -> None:
    tbl_pr = table._tbl.tblPr
    borders = tbl_pr.first_child_found_in("w:tblBorders")
    if borders is None:
        borders = OxmlElement("w:tblBorders")
        tbl_pr.append(borders)

    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        node = borders.find(qn(f"w:{edge}"))
        if node is None:
            node = OxmlElement(f"w:{edge}")
            borders.append(node)
        node.set(qn("w:val"), "nil")


def set_table_bottom_border(table, *, size: int = 8, color: str = "000000") -> None:
    tbl_pr = table._tbl.tblPr
    borders = tbl_pr.first_child_found_in("w:tblBorders")
    if borders is None:
        borders = OxmlElement("w:tblBorders")
        tbl_pr.append(borders)

    bottom = borders.find(qn("w:bottom"))
    if bottom is None:
        bottom = OxmlElement("w:bottom")
        borders.append(bottom)
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), str(size))
    bottom.set(qn("w:space"), "0")
    bottom.set(qn("w:color"), color)


def add_page_number_field(paragraph, *, ascii_font: str, east_asia_font: str, size_pt: float, bold: bool) -> None:
    begin_run = paragraph.add_run()
    set_run_font(begin_run, ascii_font, east_asia_font, size_pt, bold)
    fld_char_begin = OxmlElement("w:fldChar")
    fld_char_begin.set(qn("w:fldCharType"), "begin")
    begin_run._r.append(fld_char_begin)

    instr_run = paragraph.add_run()
    set_run_font(instr_run, ascii_font, east_asia_font, size_pt, bold)
    instr_text = OxmlElement("w:instrText")
    instr_text.set(qn("xml:space"), "preserve")
    instr_text.text = " PAGE "
    instr_run._r.append(instr_text)

    separate_run = paragraph.add_run()
    set_run_font(separate_run, ascii_font, east_asia_font, size_pt, bold)
    fld_char_separate = OxmlElement("w:fldChar")
    fld_char_separate.set(qn("w:fldCharType"), "separate")
    separate_run._r.append(fld_char_separate)

    text_run = paragraph.add_run("1")
    set_run_font(text_run, ascii_font, east_asia_font, size_pt, bold)

    end_run = paragraph.add_run()
    set_run_font(end_run, ascii_font, east_asia_font, size_pt, bold)
    fld_char_end = OxmlElement("w:fldChar")
    fld_char_end.set(qn("w:fldCharType"), "end")
    end_run._r.append(fld_char_end)


def configure_header(document: Document, header_lines: list[str]) -> None:
    section = document.sections[0]
    section.header_distance = Cm(1.27)
    section.footer_distance = Cm(1.27)
    header = section.header

    for paragraph in list(header.paragraphs):
        paragraph._element.getparent().remove(paragraph._element)
    for table in list(header.tables):
        table._element.getparent().remove(table._element)

    content_width = section.page_width - section.left_margin - section.right_margin
    table = header.add_table(rows=1, cols=3, width=content_width)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    remove_table_borders(table)
    set_table_bottom_border(table)

    left_cell, center_cell, right_cell = table.rows[0].cells
    left_cell.width = content_width * 0.2
    center_cell.width = content_width * 0.6
    right_cell.width = content_width * 0.2

    for cell in (left_cell, center_cell, right_cell):
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        paragraph = cell.paragraphs[0]
        paragraph.paragraph_format.space_before = Pt(0)
        paragraph.paragraph_format.space_after = Pt(0)

    text = header_lines[0] if header_lines else ""
    center_paragraph = center_cell.paragraphs[0]
    center_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = center_paragraph.add_run(text)
    set_run_font(run, "宋体", "宋体", 10, True)

    right_paragraph = right_cell.paragraphs[0]
    right_paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    add_page_number_field(right_paragraph, ascii_font="宋体", east_asia_font="宋体", size_pt=10, bold=True)


def add_numbered_line(
    document: Document,
    *,
    page_line_no: int,
    code_line: str,
    page_index: int,
    row_index: int,
    lines_per_page: int,
    font_name: str,
    font_size: float,
    line_no_font: str,
    tab_stop_cm: float,
) -> None:
    section = document.sections[-1]
    printable_height_pt = (
        section.page_height.pt
        - section.top_margin.pt
        - section.bottom_margin.pt
        - section.header_distance.pt
        - section.footer_distance.pt
    )
    line_height_pt = printable_height_pt / lines_per_page

    paragraph = document.add_paragraph()
    fmt = paragraph.paragraph_format
    fmt.alignment = WD_ALIGN_PARAGRAPH.LEFT
    fmt.left_indent = Cm(0)
    fmt.first_line_indent = Cm(0)
    fmt.space_before = Pt(0)
    fmt.space_after = Pt(0)
    fmt.line_spacing_rule = WD_LINE_SPACING.EXACTLY
    fmt.line_spacing = Pt(line_height_pt)
    fmt.page_break_before = page_index > 0 and row_index == 0
    number_tab_cm = max(0.8, tab_stop_cm - 0.25)
    fmt.tab_stops.add_tab_stop(Cm(number_tab_cm), WD_TAB_ALIGNMENT.RIGHT)
    fmt.tab_stops.add_tab_stop(Cm(tab_stop_cm), WD_TAB_ALIGNMENT.LEFT)

    number_run = paragraph.add_run(f"\t{page_line_no}\t")
    set_run_font(number_run, line_no_font, line_no_font, font_size)

    code_run = paragraph.add_run(code_line.rstrip("\r\n"))
    set_run_font(code_run, font_name, font_name, font_size)


def build_pages_from_code_lines(
    code_lines: list[str],
    *,
    lines_per_page: int,
    font_size: float,
    left_right_margin_cm: float,
    number_col_cm: float,
    max_blank_lines_per_page: int,
) -> tuple[list[list[str]], int]:
    code_width_pt = (
        Cm(DEFAULT_PAGE_WIDTH_CM).pt
        - Cm(left_right_margin_cm).pt
        - Cm(left_right_margin_cm).pt
        - Cm(number_col_cm).pt
    )
    max_units = max(20, int(code_width_pt * 2 / font_size) - 2)
    layout_lines = expand_code_lines_for_layout(code_lines, max_units)
    pages = paginate_lines(layout_lines, lines_per_page, max_blank_lines_per_page)
    return pages, len(layout_lines)


def write_pages_to_docx(
    output_path: Path,
    *,
    pages: list[list[str]],
    header_lines: list[str],
    lines_per_page: int,
    font_name: str,
    font_size: float,
    line_no_font: str,
    top_bottom_margin_cm: float,
    left_right_margin_cm: float,
    number_col_cm: float,
) -> None:
    output = Document()
    configure_page(
        output.sections[0],
        top_bottom_margin_cm=top_bottom_margin_cm,
        left_right_margin_cm=left_right_margin_cm,
    )
    clear_document_content(output)
    configure_header(output, header_lines)

    for page_index, page_lines in enumerate(pages):
        for row_index, line_text in enumerate(page_lines):
            add_numbered_line(
                output,
                page_line_no=row_index + 1,
                code_line=line_text,
                page_index=page_index,
                row_index=row_index,
                lines_per_page=lines_per_page,
                font_name=font_name,
                font_size=font_size,
                line_no_font=line_no_font,
                tab_stop_cm=number_col_cm,
            )

    output.save(str(output_path))


def normalize_extensions(values: list[str] | None, project_dir: Path | None = None) -> set[str]:
    if values:
        result = set()
        for value in values:
            ext = value if value.startswith(".") else f".{value}"
            result.add(ext.lower())
        return result

    if project_dir and project_dir.exists():
        frameworks = detect_framework(project_dir)
        if frameworks:
            extensions = set()
            for fw in frameworks:
                extensions.update(FRAMEWORK_EXTENSIONS.get(fw, set()))
            return extensions

    return set(DEFAULT_INCLUDE_EXTENSIONS)


def discover_code_files(project_dir: Path, include_extensions: set[str]) -> list[Path]:
    files = []
    for path in sorted(project_dir.rglob("*")):
        if not path.is_file():
            continue
        if any(ignored in path.parts for ignored in IGNORE_DIRS):
            continue
        if path.suffix.lower() not in include_extensions:
            continue
        files.append(path)
    return files


def read_text(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return path.read_text(encoding="utf-8", errors="ignore")


def line_cost_for_file(project_dir: Path, file_path: Path) -> list[str]:
    rel = file_path.relative_to(project_dir).as_posix()
    return [f"# FILE: {rel}", *read_text(file_path).splitlines(), ""]


def build_code_lines(project_dir: Path, files: list[Path]) -> list[str]:
    code_lines: list[str] = []
    for file_path in files:
        code_lines.extend(line_cost_for_file(project_dir, file_path))
    return code_lines


def trim_pages(pages: list[list[str]], keep_pages: int, edge_pages: int) -> tuple[list[list[str]], bool]:
    if len(pages) <= keep_pages:
        return pages, False
    return pages[:edge_pages] + pages[-edge_pages:], True


def priority_rank(path: Path, priorities: list[str]) -> int:
    try:
        return priorities.index(path.suffix.lower())
    except ValueError:
        return len(priorities)


def select_files_by_page_budget(
    project_dir: Path,
    files: list[Path],
    *,
    priority_exts: list[str],
    max_pages: int,
    lines_per_page: int,
    font_size: float,
    left_right_margin_cm: float,
    number_col_cm: float,
    max_blank_lines_per_page: int,
) -> tuple[list[Path], int]:
    if max_pages <= 0:
        raise SystemExit("--max-pages 必须大于 0")

    ranked_files = []
    for path in files:
        code_lines = line_cost_for_file(project_dir, path)
        pages, visual_line_count = build_pages_from_code_lines(
            code_lines,
            lines_per_page=lines_per_page,
            font_size=font_size,
            left_right_margin_cm=left_right_margin_cm,
            number_col_cm=number_col_cm,
            max_blank_lines_per_page=max_blank_lines_per_page,
        )
        ranked_files.append((path, len(pages), visual_line_count))

    ranked_files.sort(key=lambda item: (priority_rank(item[0], priority_exts), item[1], item[0].as_posix()))

    selected: list[Path] = []
    selected_pages = 0
    current_code_lines: list[str] = []
    for path, _page_count, _visual_lines in ranked_files:
        candidate_lines = current_code_lines + line_cost_for_file(project_dir, path)
        candidate_pages, _ = build_pages_from_code_lines(
            candidate_lines,
            lines_per_page=lines_per_page,
            font_size=font_size,
            left_right_margin_cm=left_right_margin_cm,
            number_col_cm=number_col_cm,
            max_blank_lines_per_page=max_blank_lines_per_page,
        )
        if len(candidate_pages) > max_pages:
            continue
        selected.append(path)
        current_code_lines = candidate_lines
        selected_pages = len(candidate_pages)

    selected.sort()
    return selected, selected_pages


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="将项目代码汇总为一个 DOCX，每页固定行数并添加页内行号。"
    )
    parser.add_argument("project_dir", nargs="?", type=Path, default=Path("."),
                        help="项目根目录，默认当前目录")
    parser.add_argument("output_docx", nargs="?", type=Path, default=Path("项目代码.docx"),
                        help="输出 DOCX 路径，默认当前目录下的 '项目代码.docx'")
    parser.add_argument("--project-name", help="页眉显示名称，默认取项目目录名")
    parser.add_argument("--lines-per-page", type=int, default=DEFAULT_LINES_PER_PAGE)
    parser.add_argument("--font-name", default=DEFAULT_FONT_NAME)
    parser.add_argument("--line-no-font", default=DEFAULT_LINE_NO_FONT)
    parser.add_argument("--font-size", type=float, default=DEFAULT_FONT_SIZE)
    parser.add_argument("--top-bottom-margin-cm", type=float, default=DEFAULT_TOP_BOTTOM_MARGIN_CM)
    parser.add_argument("--left-right-margin-cm", type=float, default=DEFAULT_LEFT_RIGHT_MARGIN_CM)
    parser.add_argument("--number-col-cm", type=float, default=DEFAULT_NUMBER_COL_CM)
    parser.add_argument("--max-blank-lines-per-page", type=int, default=DEFAULT_MAX_BLANK_LINES_PER_PAGE)
    parser.add_argument("--keep-pages", type=int, default=DEFAULT_KEEP_PAGES)
    parser.add_argument("--edge-pages", type=int, default=DEFAULT_EDGE_PAGES)
    parser.add_argument("--max-pages", type=int, default=DEFAULT_MAX_PAGES)
    parser.add_argument(
        "--include-ext",
        action="append",
        help="仅汇总指定扩展名，可重复传入，如 --include-ext .html --include-ext .css",
    )
    parser.add_argument(
        "--priority-ext",
        action="append",
        help="完整文件优先模式下的扩展名优先级，可重复传入",
    )
    parser.add_argument(
        "--selection-mode",
        choices=["edge-trim", "prioritized-complete"],
        default="edge-trim",
        help="edge-trim: 超页数时保留前后页；prioritized-complete: 在页数上限内尽量保留完整文件",
    )
    return parser


def main() -> None:
    args = build_parser().parse_args()

    if not args.project_dir.is_dir():
        raise SystemExit(f"项目目录不存在: {args.project_dir}")
    if args.lines_per_page <= 0:
        raise SystemExit("--lines-per-page 必须大于 0")
    if args.font_size <= 0:
        raise SystemExit("--font-size 必须大于 0")
    if args.top_bottom_margin_cm <= 0 or args.left_right_margin_cm <= 0:
        raise SystemExit("页边距必须大于 0")
    if args.number_col_cm <= 0:
        raise SystemExit("--number-col-cm 必须大于 0")
    if args.max_blank_lines_per_page < 0:
        raise SystemExit("--max-blank-lines-per-page 不能小于 0")
    if args.keep_pages <= 0 or args.edge_pages <= 0:
        raise SystemExit("--keep-pages 和 --edge-pages 必须大于 0")
    if args.max_pages <= 0:
        raise SystemExit("--max-pages 必须大于 0")
    if args.edge_pages * 2 != args.keep_pages:
        raise SystemExit("当前规则要求 --keep-pages 必须等于 --edge-pages * 2")

    include_extensions = normalize_extensions(args.include_ext, args.project_dir)
    files = discover_code_files(args.project_dir, include_extensions)
    priority_exts = list(normalize_extensions(args.priority_ext, args.project_dir)) if args.priority_ext else list(include_extensions)

    selected_files = files
    code_lines = build_code_lines(args.project_dir, selected_files)
    pages, visual_line_count = build_pages_from_code_lines(
        code_lines,
        lines_per_page=args.lines_per_page,
        font_size=args.font_size,
        left_right_margin_cm=args.left_right_margin_cm,
        number_col_cm=args.number_col_cm,
        max_blank_lines_per_page=args.max_blank_lines_per_page,
    )
    trimmed = False

    if args.selection_mode == "prioritized-complete":
        selected_files, selected_file_pages = select_files_by_page_budget(
            args.project_dir,
            files,
            priority_exts=priority_exts,
            max_pages=args.max_pages,
            lines_per_page=args.lines_per_page,
            font_size=args.font_size,
            left_right_margin_cm=args.left_right_margin_cm,
            number_col_cm=args.number_col_cm,
            max_blank_lines_per_page=args.max_blank_lines_per_page,
        )
        code_lines = build_code_lines(args.project_dir, selected_files)
        selected_pages, visual_line_count = build_pages_from_code_lines(
            code_lines,
            lines_per_page=args.lines_per_page,
            font_size=args.font_size,
            left_right_margin_cm=args.left_right_margin_cm,
            number_col_cm=args.number_col_cm,
            max_blank_lines_per_page=args.max_blank_lines_per_page,
        )
        print(f"完整文件模式预估页数: {selected_file_pages}")
        trimmed = len(selected_files) < len(files)
    else:
        selected_pages, trimmed = trim_pages(pages, args.keep_pages, args.edge_pages)

    project_name = args.project_name or args.project_dir.name
    header_lines = [project_name]

    detected_frameworks = detect_framework(args.project_dir)
    if detected_frameworks:
        print(f"检测到框架: {', '.join(detected_frameworks)}")

    args.output_docx.parent.mkdir(parents=True, exist_ok=True)
    write_pages_to_docx(
        args.output_docx,
        pages=selected_pages,
        header_lines=header_lines,
        lines_per_page=args.lines_per_page,
        font_name=args.font_name,
        font_size=args.font_size,
        line_no_font=args.line_no_font,
        top_bottom_margin_cm=args.top_bottom_margin_cm,
        left_right_margin_cm=args.left_right_margin_cm,
        number_col_cm=args.number_col_cm,
    )

    print(f"已生成: {args.output_docx}")
    print(f"选择模式: {args.selection_mode}")
    print(f"包含扩展名: {', '.join(sorted(include_extensions))}")
    print(f"收集代码文件数: {len(files)}")
    print(f"输出代码文件数: {len(selected_files)}")
    print(f"原始代码行数: {len(code_lines)}")
    print(f"版式行数: {visual_line_count}")
    print(f"原始页数: {len(pages)}")
    print(f"输出页数: {len(selected_pages)}")
    print(f"是否裁剪为前后页: {'是' if trimmed else '否'}")


if __name__ == "__main__":
    main()
