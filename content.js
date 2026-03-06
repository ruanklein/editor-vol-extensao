// Busca a caixa de texto do Artigo (name="texto")
// OU a caixa de texto da Dica (name="descricao" com rows="20", ignorando a descrição curta de artigos)
const textarea = document.querySelector('textarea[name="texto"], textarea[name="descricao"][rows="20"]');

if (textarea) {
    // 1. Oculta a caixa original do VOL
    textarea.style.display = 'none';

    // 2. Limpa qualquer iframe fantasma que o navegador tenha tentado restaurar do histórico
    const oldIframe = document.getElementById('vol-editor-iframe');
    if (oldIframe) {
        oldIframe.remove();
    }

    // 3. Cria uma janela blindada fresquinha para o seu editor
    const iframe = document.createElement('iframe');
    iframe.id = 'vol-editor-iframe';

    // O "?t=..." funciona como um "Bust Cache". Ele engana o Chrome para que o navegador
    // nunca tente carregar aquele erro de arquivo movido/excluído do histórico.
    iframe.src = chrome.runtime.getURL('index.html') + '?t=' + Date.now();
    iframe.style.width = '100%';
    iframe.style.height = '700px';
    iframe.style.border = '1px solid #ccc';
    iframe.style.borderRadius = '8px';
    iframe.style.marginTop = '15px';

    textarea.parentNode.insertBefore(iframe, textarea);

    // 4. Quando carregar, passa o conteúdo que estava no VOL para o editor fatiar em blocos
    iframe.onload = function() {
        if (textarea.value && textarea.value.trim() !== '') {
            iframe.contentWindow.postMessage({
                action: 'loadInitialContent',
                html: textarea.value
            }, '*');
        }
    };

    // 5. Fica escutando as mensagens do editor para salvar de volta
    window.addEventListener('message', function(event) {
        if (event.data && event.data.action === 'atualizarTextarea') {
            textarea.value = event.data.html;
        }
    });
}
