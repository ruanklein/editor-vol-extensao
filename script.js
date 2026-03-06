const inputContainer = document.getElementById('input-container');
const previewOutput = document.getElementById('preview-output');

window.addEventListener('message', function(event) {
    if (event.data && event.data.action === 'loadInitialContent') {
        document.getElementById('input-container').innerHTML = '';
        parseHtmlToBlocks(event.data.html);
    }
});

function parseHtmlToBlocks(htmlString) {
    let rawHtml = htmlString.trim();

    if (rawHtml.startsWith('<div>') && rawHtml.endsWith('</div>')) {
        rawHtml = rawHtml.substring(5, rawHtml.length - 6).trim();
    }

    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = rawHtml;
    let currentHtml = "";

    function flush() {
        let clean = currentHtml.replace(/^(<br\s*\/?>|\s)+|(<br\s*\/?>|\s)+$/gi, '');
        if (clean) {
            addBlock('texto', clean);
        }
        currentHtml = "";
    }

    Array.from(tempDiv.childNodes).forEach(node => {
        if (node.nodeName === 'H1') {
            flush();
            addBlock('titulo', node.textContent);
        } else if (node.nodeName === 'BLOCKQUOTE') {
            flush();
            addBlock('citacao', node.innerHTML);
        } else if (node.nodeName === 'UL') {
            flush();
            let listHtml = node.innerHTML.replace(/<li[^>]*>/gi, '').replace(/<\/li>/gi, '<br/>');
            addBlock('lista', listHtml);
        } else if (node.nodeName === 'OL') {
            flush();
            let listHtml = node.innerHTML.replace(/<li[^>]*>/gi, '').replace(/<\/li>/gi, '<br/>');
            addBlock('lista-num', listHtml);
        } else if (node.nodeName === 'PRE') {
            flush();
            addBlock('codigo', node.innerHTML);
        } else if (node.nodeName === 'DIV') {
            if (node.classList.contains('destaque')) {
                flush();
                addBlock('comando', node.innerHTML);
            } else if (node.classList.contains('codigo')) {
                flush();
                addBlock('configuracao', node.innerHTML);
            } else if (node.querySelector('samp') && node.textContent.trim() === node.querySelector('samp').textContent.trim()) {
                flush();
                addBlock('saida-comando', node.querySelector('samp').innerHTML);
            } else {
                currentHtml += node.outerHTML;
            }
        } else if (node.nodeName === 'IFRAME') {
            flush();
            const match = node.src.match(/embed\/([^?]+)/);
            if (match) addBlock('youtube', `https://www.youtube.com/watch?v=${match[1]}`);
                else currentHtml += node.outerHTML;
        } else if (node.nodeName === 'P' && node.textContent.includes('AVISO AO MODERADOR')) {
            flush();
            const imgMatch = node.textContent.match(/"([^"]+)"/);
            if (imgMatch) addBlock('imagem', imgMatch[1]);
            else currentHtml += node.outerHTML;
        } else if (node.nodeName === 'BR') {
            currentHtml += "<br/>";
        } else if (node.nodeType === Node.TEXT_NODE) {
            currentHtml += node.textContent;
        } else {
            currentHtml += node.outerHTML;
        }
    });

    flush();

    if (document.querySelectorAll('.block-input').length === 0 && rawHtml !== "") {
        addBlock('texto', rawHtml);
    }

    updatePreview();
}

document.addEventListener('click', function(e) {
    let target = e.target.closest('button, .close-btn');
    if (!target) return;

    let action = target.dataset.action;
    if (action === 'changeView') changeView(target.dataset.mode);
    else if (action === 'toggleHelp') toggleHelp();
    else if (action === 'addBlock') addBlock(target.dataset.type);
    else if (action === 'clearAllBlocks') clearAllBlocks();
    else if (action === 'moveBlock') moveBlock(target, parseInt(target.dataset.dir));
    else if (action === 'duplicateBlock') duplicateBlock(target);
    else if (action === 'removeBlock') removeBlock(target);
});

document.addEventListener('mousedown', function(e) {
    let target = e.target.closest('.btn-tool');
    if (!target) return;

    e.preventDefault();
    let action = target.dataset.action;
    if (action === 'applyFormat') applyFormat(target.dataset.format, e);
    else if (action === 'insertSymbol') insertSymbol(target.dataset.symbol, e);
});

document.addEventListener('input', function(e) {
    if (e.target.classList.contains('simple-input') || e.target.classList.contains('editable-box')) {
        updatePreview();
    }
});

function changeView(mode) {
    const editorSide = document.querySelector('.editor-side');
    const previewSide = document.querySelector('.preview-side');
    const btns = document.querySelectorAll('.btn-view');

    editorSide.classList.remove('hidden', 'full-width');
    previewSide.classList.remove('hidden', 'full-width');

    btns.forEach(b => b.classList.remove('active'));
    document.getElementById(`btn-${mode}`).classList.add('active');

    if (mode === 'editor') {
        previewSide.classList.add('hidden');
        editorSide.classList.add('full-width');
    } else if (mode === 'preview') {
        editorSide.classList.add('hidden');
        previewSide.classList.add('full-width');
    }
}

function toggleHelp() {
    const modal = document.getElementById('help-modal');
    if (!modal) return;
    modal.style.display = (window.getComputedStyle(modal).display === "none") ? "flex" : "none";
}

window.onclick = function(event) {
    const modal = document.getElementById('help-modal');
    if (modal && event.target == modal) modal.style.display = "none";
}

function clearAllBlocks() {
    if (!confirm("Tem certeza que deseja apagar TODOS os blocos? Isso não pode ser desfeito.")) {
        return;
    }
    document.getElementById('input-container').innerHTML = '';
    updatePreview();
}

function addBlock(type, initialContent = "") {
    const div = document.createElement('div');
    div.className = 'block-input';
    div.dataset.type = type;

    let headerHtml = `<div class="block-header">
    <strong>${type.toUpperCase().replace('-', ' ')}</strong>
    <div class="header-controls">
    <button class="btn-control" data-action="moveBlock" data-dir="-1">Subir</button>
    <button class="btn-control" data-action="moveBlock" data-dir="1">Descer</button>
    <button class="btn-control" data-action="duplicateBlock" title="Duplicar">📄</button>
    <button class="btn-remove" data-action="removeBlock" title="Remover">X</button>
    </div>
    </div>`;

    let toolsHtml = '';

    if (['texto', 'lista', 'lista-num', 'citacao'].includes(type)) {
        toolsHtml = `<div class="tools">
        <button class="btn-tool" data-action="applyFormat" data-format="bold" title="Negrito (Ctrl+B)"><b>B</b></button>
        <button class="btn-tool" data-action="applyFormat" data-format="italic" title="Itálico (Ctrl+I)"><i>I</i></button>
        <button class="btn-tool" data-action="applyFormat" data-format="strikeThrough" title="Tachado (Ctrl+D)"><s>S</s></button>
        <button class="btn-tool" data-action="applyFormat" data-format="kbd" title="Tecla (Ctrl+K)">⌨</button>
        <button class="btn-tool" data-action="applyFormat" data-format="emphasis" title="Ênfase (Ctrl+E)">📝</button>
        <button class="btn-tool" data-action="applyFormat" data-format="link" title="Link (Ctrl+L)">🔗</button>
        <button class="btn-tool" data-action="applyFormat" data-format="clear" title="Limpar Formatação">🧹</button>
        <span style="margin-left:5px; margin-right:5px; color:#ddd">|</span>
        <button class="btn-tool" data-action="insertSymbol" data-symbol="&larr;" title="Seta para Esquerda">←</button>
        <button class="btn-tool" data-action="insertSymbol" data-symbol="&uarr;" title="Seta para Cima">↑</button>
        <button class="btn-tool" data-action="insertSymbol" data-symbol="&darr;" title="Seta para Baixo">↓</button>
        <button class="btn-tool" data-action="insertSymbol" data-symbol="&rarr;" title="Seta para Direita">→</button>
        </div>`;
    } else if (type === 'comando') {
        toolsHtml = `<div class="tools">
        <button class="btn-tool" data-action="applyFormat" data-format="link" title="Link (Ctrl+L)">🔗 Link</button>
        </div>`;
    }

    let inputHtml = '';
    let contentStyle = "";
    let placeholder = "";
    let extraClass = "";

    if (type === 'comando') {
        contentStyle = "font-family: monospace; background-color: #f8f8f8;";
        placeholder = "Digite o comando aqui...";
        inputHtml = `<div class="editable-box" contenteditable="true" style="${contentStyle}" data-placeholder="${placeholder}"></div>`;
    } else if (type === 'saida-comando') {
        contentStyle = "font-family: monospace; background-color: #f8f8f8;";
        placeholder = "Cole a saída do terminal aqui...";
        inputHtml = `<div class="editable-box" contenteditable="true" style="${contentStyle}" data-placeholder="${placeholder}"></div>`;
    } else if (type === 'configuracao') {
        extraClass = "code-block-style";
        contentStyle = "background-color: #f4f4f4; color: #333; border: 1px solid #ccc;";
        placeholder = "Cole o conteúdo do arquivo de configuração (.conf, .ini, etc)...";
        inputHtml = `<div class="editable-box ${extraClass}" contenteditable="true" style="${contentStyle}" data-placeholder="${placeholder}"></div>`;
    } else if (type === 'codigo') {
        extraClass = "code-block-style";
        placeholder = "Cole seu código fonte aqui (scripts, C, Python, etc)...";
        inputHtml = `<div class="editable-box ${extraClass}" contenteditable="true" style="${contentStyle}" data-placeholder="${placeholder}"></div>`;
    } else if (type === 'lista' || type === 'lista-num') {
        placeholder = "Digite o item 1\nDigite o item 2...";
        inputHtml = `<div class="editable-box" contenteditable="true" data-placeholder="${placeholder}"></div>`;
    } else if (type === 'texto') {
        placeholder = "Escreva seus parágrafos aqui. Use Ctrl+B para negrito, etc.";
        inputHtml = `<div class="editable-box" contenteditable="true" data-placeholder="${placeholder}"></div>`;
    } else if (type === 'citacao') {
        contentStyle = "border-left: 4px solid #ccc; padding-left: 10px; font-style: italic; color: #555; background-color: #fcfcfc;";
        placeholder = "Digite a citação aqui. Use Ctrl+B para negrito, etc.";
        inputHtml = `<div class="editable-box" contenteditable="true" style="${contentStyle}" data-placeholder="${placeholder}"></div>`;
    } else if (type === 'youtube') {
        inputHtml = `<input type="text" class="simple-input" style="width:100%; padding:8px;" placeholder="Cole o link do YouTube...">`;
    } else if (type === 'imagem') {
        inputHtml = `<input type="text" class="simple-input" style="width:100%; padding:8px;" placeholder="Nome do arquivo da imagem...">`;
    } else if (type === 'titulo') {
        inputHtml = `<input type="text" class="simple-input" style="width:100%; padding:8px; font-size:1.2em; font-weight:bold" placeholder="Digite o título...">`;
    }

    div.innerHTML = headerHtml + toolsHtml + inputHtml;
    setupEvents(div);
    inputContainer.appendChild(div);

    if (initialContent) {
        const simpleInput = div.querySelector('.simple-input');
        const editableBox = div.querySelector('.editable-box');
        if (simpleInput) simpleInput.value = initialContent;
        if (editableBox) editableBox.innerHTML = initialContent;
    }

    if (!initialContent) {
        div.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

function setupEvents(blockElement) {
    const editable = blockElement.querySelector('.editable-box');
    if (!editable) return;

    editable.addEventListener('paste', function(e) {
        e.preventDefault();
        const text = (e.originalEvent || e).clipboardData.getData('text/plain');
        document.execCommand("insertText", false, text);
    });

    editable.addEventListener('keydown', function(e) {
        if (e.ctrlKey && !e.shiftKey && !e.altKey) {
            const key = e.key.toLowerCase();
            const map = {
                'b': 'bold',
                'i': 'italic',
                'd': 'strikeThrough',
                'k': 'kbd',
                'e': 'emphasis',
                'l': 'link'
            };
            if (map[key]) {
                e.preventDefault();
                applyFormat(map[key], e);
            }
        }
    });
}

function insertSymbol(symbol, event) {
    document.execCommand('insertHTML', false, symbol);
    updatePreview();
}

function applyFormat(formatType, event) {
    const selection = window.getSelection();
    if (!selection.rangeCount) return;

    const range = selection.getRangeAt(0);
    const selectedText = selection.toString();

    if (selectedText.length === 0 && formatType !== 'clear') return;

    if (selectedText && /^\s|\s$/.test(selectedText)) {
        alert("A seleção não pode começar nem terminar com espaços.");
        return;
    }

    if (formatType === 'clear') {
        document.execCommand('removeFormat', false, null);
        document.execCommand('unlink', false, null);
        updatePreview();
        return;
    }

    const nativeFormats = {
        bold: 'bold',
        italic: 'italic',
        strikeThrough: 'strikeThrough'
    };

    if (nativeFormats[formatType]) {
        document.execCommand(nativeFormats[formatType], false, null);

        const newRange = selection.getRangeAt(0);
        newRange.collapse(false);
        selection.removeAllRanges();
        selection.addRange(newRange);

        document.execCommand(nativeFormats[formatType], false, null);
        updatePreview();
        return;
    }

    if (formatType === 'link') {
        const url = prompt("Insira a URL:");
        if (url) {
            document.execCommand('createLink', false, url);
            const newRange = selection.getRangeAt(0);
            newRange.collapse(false);
            selection.removeAllRanges();
            selection.addRange(newRange);
            document.execCommand('unlink', false, null);
        }
        updatePreview();
        return;
    }

    // Separa a seleção por quebras de linha para garantir que a formatação não quebre
    // a estrutura HTML das listas ao ser exportada
    if (formatType === 'kbd') {
        let formattedText = selectedText.split(/\r?\n/).map(line => line.trim() ? `<kbd>${line}</kbd>` : line).join('<br/>');
        document.execCommand('insertHTML', false, formattedText);
        updatePreview();
        return;
    }

    if (formatType === 'emphasis') {
        let formattedText = selectedText.split(/\r?\n/).map(line => line.trim() ? `<code><em>${line}</em></code>` : line).join('<br/>');
        document.execCommand('insertHTML', false, formattedText);
        updatePreview();
        return;
    }

    updatePreview();
}

function removeBlock(btn) {
    btn.closest('.block-input').remove();
    updatePreview();
}

function moveBlock(btn, direction) {
    const block = btn.closest('.block-input');
    const parent = block.parentNode;
    if (direction === -1 && block.previousElementSibling)
        parent.insertBefore(block, block.previousElementSibling);
    if (direction === 1 && block.nextElementSibling)
        parent.insertBefore(block.nextElementSibling, block);
    updatePreview();
}

function duplicateBlock(btn) {
    const block = btn.closest('.block-input');
    const clone = block.cloneNode(true);
    setupEvents(clone);
    block.parentNode.insertBefore(clone, block.nextSibling);
    updatePreview();
}

function cleanContent(html) {
    let clean = html;
    clean = clean.replace(/\u200B/g, '');
    clean = clean.replace(/ style="[^"]*"/gi, '');
    clean = clean.replace(/ class="[^"]*"/gi, '');
    clean = clean.replace(/<\/?span[^>]*>/gi, '');

    // Força padronização do BR logo de início
    clean = clean.replace(/<br\s*\/?>/gi, '<br/>');

    clean = clean.replace(/<div[^>]*>\s*<br\/>\s*<\/div>/gi, '<br/>');
    clean = clean.replace(/<div[^>]*>/gi, '<br/>');
    clean = clean.replace(/<\/div>/gi, '');
    clean = clean.replace(/(<br\/>){3,}/gi, '<br/><br/>');

    clean = clean.replace(/^<br\/>/i, '');
    clean = clean.replace(/[\u201C\u201D]/g, '"');
    return clean;
}

function generateHtml(isExport) {
    let html = "";
    const blocks = document.querySelectorAll('.block-input');

    blocks.forEach((block, index) => {
        const type = block.dataset.type;
        const simpleInput = block.querySelector('.simple-input');
        const editableBox = block.querySelector('.editable-box');

        let content = simpleInput ? simpleInput.value : (editableBox ? editableBox.innerHTML : "");
        content = cleanContent(content);

        if (isExport) {
            content = content.replace(/←/g, '&larr;')
            .replace(/↑/g, '&uarr;')
            .replace(/→/g, '&rarr;')
            .replace(/↓/g, '&darr;');
        }

        if (content.trim() !== "" && content !== "<br/>") {
            const codeBreak = isExport ? "\n\n" : "\n";

            if (type === 'titulo') {
                html += `<h1>${content}</h1>${codeBreak}`;
            } else if (type === 'texto') {
                const nextBlock = blocks[index + 1];
                const isNextList = (nextBlock && (nextBlock.dataset.type === 'lista' || nextBlock.dataset.type === 'lista-num'));
                if (isNextList) {
                    html += `${content}${codeBreak}`;
                } else {
                    html += `${content}<br/><br/>${codeBreak}`;
                }
            } else if (type === 'citacao') {
                let prefix = "";
                if (index > 0) {
                    let strippedHtml = html.trimEnd();
                    if (!strippedHtml.endsWith('<br/>')) {
                        prefix = "<br/><br/>";
                    }
                }
                html += `${prefix}<blockquote>${content}</blockquote><br/>${codeBreak}`;
            } else if (type === 'comando') {
                html += `<div class="destaque" style="background-color: #f0f8ff; padding: 10px; border-radius: 4px; font-family: monospace; white-space: pre-wrap; border: 1px solid #ddd; margin: 5px 0; font-weight: bold;">${content}</div><br/>${codeBreak}`;
            } else if (type === 'saida-comando') {
                html += `<div style="background-color: #ffffff; padding: 10px; border: 1px solid #ccc; border-radius: 4px; font-family: Consolas, 'Courier New', monospace; font-size: 13px; white-space: pre-wrap; margin: 5px 0;"><samp>${content}</samp></div><br/>${codeBreak}`;
            } else if (type === 'configuracao') {
                html += `<div class='codigo'>${content}</div><br/>${codeBreak}`;
            } else if (type === 'codigo') {
                let cleanCode = content.replace(/<br\/>/gi, '\n');
                html += `<pre class="prettyprint">${cleanCode}</pre><br/>${codeBreak}`;
            } else if (type === 'lista' || type === 'lista-num') {
                let rawList = content.replace(/<\/?(ul|ol|li)[^>]*>/gi, '<br/>');
                let listContent = rawList.replace(/<br\/>/gi, '\n');
                const items = listContent.split('\n');
                let listItemsHtml = "";
                items.forEach(item => {
                    let cleanItem = item.trim();
                    if (cleanItem !== "") listItemsHtml += `<li>${cleanItem}</li>`;
                });
                if (listItemsHtml) {
                    const tag = (type === 'lista') ? 'ul' : 'ol';
                    html += `<${tag}>${listItemsHtml}</${tag}><br/>${codeBreak}`;
                }
            } else if (type === 'youtube') {
                const videoId = getYoutubeId(content);
                if (videoId) {
                    if (isExport) {
                        html += `<iframe width="560" height="315" src="https://www.youtube.com/embed/${videoId}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe><br/><br/>${codeBreak}`;
                    } else {
                        html += `<div class="youtube-placeholder">VIDEO ID: ${videoId}<br>Se inseriu um link válido, o vídeo ficará aqui após a publicação.</div>\n`;
                    }
                } else {
                    if (!isExport) {
                        html += `<div class="youtube-placeholder" style="background-color: #ffe6e6; border: 2px dashed #ff4d4d; color: #d8000c;">⚠️ <b>Link Inválido</b><br>Cole a URL completa do YouTube.</div>\n`;
                    }
                }
            } else if (type === 'imagem') {
                if (isExport) {
                    html += `<p style="color: red; font-weight: bold; border: 1px dashed red; padding: 10px;">[AVISO AO MODERADOR: ADICIONAR IMAGEM "${content}" AQUI]</p><br/><br/>${codeBreak}`;
                } else {
                    html += `<div class="image-placeholder">Caro moderador, por favor adicione a imagem <strong>${content}</strong> aqui.</div>\n`;
                }
            }
        }
    });

    // Filtros Finais de HTML
    html = html.replace(/<b(>|\s[^>]*>)/gi, '<strong>').replace(/<\/b>/gi, '</strong>');
    html = html.replace(/<i(>|\s[^>]*>)/gi, '<em>').replace(/<\/i>/gi, '</em>');

    // Força padronização fechada (<br/>)
    html = html.replace(/<br\s*\/?>/gi, '<br/>');

    // Exterminador de tags vazias (ex: criadas ao dar Enter ou apagar texto)
    // Feito em loop para resolver casos aninhados, ex: <code><em><br/></em></code>
    let previousHtml;
    do {
        previousHtml = html;
        html = html.replace(/<(strong|em|code|kbd|h1|blockquote)[^>]*>\s*(<br\/>)?\s*<\/\1>/gi, '$2');
    } while (html !== previousHtml);

    // Substitui travessão pelo HTML entity
    html = html.replace(/—/g, '&mdash;');

    // Correção final de espaçamentos
    html = html.replace(/(<br\/>\s*){3,}/gi, '<br/><br/>');
    html = html.replace(/<\/div>\s*(<br\/>)+/gi, '</div><br/>');

    if (isExport) {
        return html.trim();
    }
    return html;
}

function getYoutubeId(url) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
}

function updatePreview() {
    previewOutput.innerHTML = generateHtml(false);
    const exportContent = generateHtml(true);
    window.parent.postMessage({ action: 'atualizarTextarea', html: exportContent }, '*');
}
