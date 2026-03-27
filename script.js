const STORAGE_MANUSCRIPT = 'nexus_manuscript';
const STORAGE_IMAGE_SIG = 'nexus_img_sig';

let currentImageData = '';
let currentDocumentName = 'documento-nexus.png';

const canvas = document.getElementById('canvas-assinatura');
const ctx = canvas.getContext('2d');

const previewWrapper = document.getElementById('preview-wrapper');
const previewImage = document.getElementById('main-doc-preview');
const overlay = document.getElementById('signature-overlay');

let drawing = false;
let isDraggingSignature = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

// Configuração inicial do traço do canvas
ctx.lineWidth = 2;
ctx.lineJoin = 'round';
ctx.lineCap = 'round';
ctx.strokeStyle = '#000';

// --- NAVEGAÇÃO ---
function showTab(tabId) {
    document.querySelectorAll('.tab-content').forEach((tab) => tab.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach((btn) => btn.classList.remove('active'));

    const targetTab = document.getElementById(`tab-${tabId}`);
    const targetBtn = document.getElementById(`btn-${tabId}`);
    
    if(targetTab) targetTab.classList.add('active');
    if(targetBtn) targetBtn.classList.add('active');
}

// --- LOGIN / LOGOFF ---
function realizarLogin(e) {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const avatar = document.getElementById('user-avatar');
    const loginPage = document.getElementById('page-login');
    const internalPage = document.getElementById('page-internal');

    if (email) { avatar.textContent = email.charAt(0).toUpperCase(); }

    loginPage.classList.remove('active');
    loginPage.classList.add('hidden-screen');
    internalPage.classList.remove('hidden-screen');
    internalPage.classList.add('active');

    showTab('inicio');
}

function realizarLogoff() {
    const loginPage = document.getElementById('page-login');
    const internalPage = document.getElementById('page-internal');

    internalPage.classList.remove('active');
    internalPage.classList.add('hidden-screen');
    loginPage.classList.remove('hidden-screen');
    loginPage.classList.add('active');

    document.getElementById('login-form').reset();
    document.getElementById('email-remetente').value = '';
    document.getElementById('email-destinatario').value = '';
    document.getElementById('nome-salvamento').value = '';
    
    currentImageData = '';
    document.getElementById('preview-actions-area').classList.add('hidden');
    document.getElementById('signed-actions').classList.add('hidden');
    overlay.classList.add('hidden');
    previewImage.removeAttribute('src');
}

// --- PROCESSAMENTO DE DOCUMENTO ---
function processarDocumento(input) {
    const file = input.files[0];
    if (!file) return;

    currentDocumentName = file.name.replace(/\.[^/.]+$/, '') + '-assinado.png';

    const reader = new FileReader();
    reader.onload = (e) => {
        currentImageData = e.target.result;
        previewImage.src = currentImageData;
        document.getElementById('preview-actions-area').classList.remove('hidden');
        document.getElementById('signed-actions').classList.add('hidden');
        overlay.classList.add('hidden');
        resetSignaturePosition();
    };
    reader.readAsDataURL(file);
}

function resetSignaturePosition() {
    overlay.style.left = '20px';
    overlay.style.top = '20px';
    overlay.style.width = '150px';
}

function aplicarAssinatura() {
    if (!currentImageData) {
        alert('Carregue um documento antes de aplicar a assinatura.');
        return;
    }

    const sig = localStorage.getItem(STORAGE_IMAGE_SIG) || localStorage.getItem(STORAGE_MANUSCRIPT);

    if (!sig || sig === 'null') {
        alert("Nenhuma assinatura cadastrada. Vá em 'Minha Assinatura' primeiro.");
        showTab('assinatura');
        return;
    }

    overlay.src = sig;
    overlay.classList.remove('hidden');
    document.getElementById('signed-actions').classList.remove('hidden');
}

// --- FINALIZAÇÃO E ENVIO ---
function finalizarEnvio() {
    const remetente = document.getElementById('email-remetente').value.trim();
    const destinatario = document.getElementById('email-destinatario').value.trim();
    const nomeDoc = document.getElementById('nome-salvamento').value.trim();

    if (!currentImageData) {
        alert('Carregue um documento antes de processar.');
        return;
    }

    if (!remetente.includes('@') || !destinatario.includes('@')) {
        alert('Por favor, preencha os e-mails corretamente.');
        return;
    }

    if (!nomeDoc) {
        alert('Defina um nome para salvar o documento.');
        return;
    }

    const lista = document.getElementById('lista-documentos-salvos');
    const linhaVazia = document.getElementById('linha-vazia');
    if (linhaVazia) linhaVazia.remove();

    const dataAtual = new Date().toLocaleDateString('pt-BR');
    const novaLinha = `
        <tr class="hover:bg-gray-50 transition-colors border-b">
            <td class="px-6 py-4 font-bold text-nexus-dark">${nomeDoc}</td>
            <td class="px-6 py-4"><span class="bg-green-100 text-green-700 px-2 py-1 rounded text-[10px] font-black uppercase">Enviado para: ${destinatario}</span></td>
            <td class="px-6 py-4 text-gray-400">${dataAtual}</td>
        </tr>
    `;

    lista.insertAdjacentHTML('afterbegin', novaLinha);
    alert(`Sucesso! Documento "${nomeDoc}" enviado de ${remetente} para ${destinatario}.`);
    showTab('inicio');
}

// --- DOWNLOAD ---
async function gerarImagemFinal() {
    if (!currentImageData) return null;
    const finalCanvas = document.createElement('canvas');
    const finalCtx = finalCanvas.getContext('2d');
    const docImg = await loadImage(currentImageData);

    finalCanvas.width = docImg.naturalWidth;
    finalCanvas.height = docImg.naturalHeight;
    finalCtx.drawImage(docImg, 0, 0);

    if (!overlay.classList.contains('hidden')) {
        const sigImg = await loadImage(overlay.src);
        
        // Fator de escala entre a prévia e a imagem original
        const scaleX = docImg.naturalWidth / previewImage.clientWidth;
        const scaleY = docImg.naturalHeight / previewImage.clientHeight;

        finalCtx.drawImage(
            sigImg, 
            parseInt(overlay.style.left) * scaleX, 
            parseInt(overlay.style.top) * scaleY, 
            overlay.clientWidth * scaleX, 
            overlay.clientHeight * scaleY
        );
    }
    return finalCanvas.toDataURL('image/png');
}

async function baixarImagem() {
    const data = await gerarImagemFinal();
    const link = document.createElement('a');
    link.download = currentDocumentName;
    link.href = data;
    link.click();
}

// --- CANVAS E SALVAMENTO ---
function limparAssinatura() { ctx.clearRect(0, 0, canvas.width, canvas.height); }

function salvarAssinatura() {
    localStorage.setItem(STORAGE_MANUSCRIPT, canvas.toDataURL('image/png'));
    alert('Manuscrito cadastrado!');
}

function salvarAssinaturaImagem() {
    const src = document.getElementById('signature-preview').src;
    if (!src || src.includes('window.location')) return alert('Selecione uma imagem primeiro.');
    localStorage.setItem(STORAGE_IMAGE_SIG, src);
    alert('Imagem da assinatura salva!');
}

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

// --- DRAG AND DROP ---
function iniciarDragAssinatura(e) {
    isDraggingSignature = true;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const rect = overlay.getBoundingClientRect();
    dragOffsetX = clientX - rect.left;
    dragOffsetY = clientY - rect.top;
}

function moverAssinatura(e) {
    if (!isDraggingSignature) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const wrapperRect = previewWrapper.getBoundingClientRect();

    let x = clientX - wrapperRect.left - dragOffsetX;
    let y = clientY - wrapperRect.top - dragOffsetY;

    // Manter dentro do container
    x = Math.max(0, Math.min(x, wrapperRect.width - overlay.clientWidth));
    y = Math.max(0, Math.min(y, wrapperRect.height - overlay.clientHeight));

    overlay.style.left = `${x}px`;
    overlay.style.top = `${y}px`;
}

// --- LISTENERS ---
document.getElementById('login-form').addEventListener('submit', realizarLogin);
document.getElementById('logout-btn')?.addEventListener('click', realizarLogoff);

document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => showTab(btn.dataset.tab));
});

document.getElementById('doc-upload').addEventListener('change', function() { processarDocumento(this); });
document.getElementById('sign-btn').addEventListener('click', aplicarAssinatura);
document.getElementById('process-btn').addEventListener('click', finalizarEnvio);
document.getElementById('download-signed-btn').addEventListener('click', baixarImagem);

// Desenho no Canvas
canvas.addEventListener('mousedown', (e) => { 
    drawing = true; 
    ctx.beginPath();
    const rect = canvas.getBoundingClientRect();
    ctx.moveTo((e.clientX - rect.left) * (canvas.width/rect.width), (e.clientY - rect.top) * (canvas.height/rect.height));
});

canvas.addEventListener('mousemove', (e) => {
    if(!drawing) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo((e.clientX - rect.left) * (canvas.width/rect.width), (e.clientY - rect.top) * (canvas.height/rect.height));
    ctx.stroke();
});

window.addEventListener('mouseup', () => drawing = false);

// Eventos de Drag
overlay.addEventListener('mousedown', iniciarDragAssinatura);
document.addEventListener('mousemove', moverAssinatura);
document.addEventListener('mouseup', () => isDraggingSignature = false);

document.getElementById('clear-signature-btn').addEventListener('click', limparAssinatura);
document.getElementById('save-drawn-signature-btn').addEventListener('click', salvarAssinatura);
document.getElementById('save-image-signature-btn').addEventListener('click', salvarAssinaturaImagem);

// Upload Preview
document.getElementById('signature-image-upload').addEventListener('change', function() {
    if (this.files && this.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
            document.getElementById('signature-preview').src = e.target.result;
            document.getElementById('img-preview-container').classList.remove('hidden');
        };
        reader.readAsDataURL(this.files[0]);
    }
});
// Variáveis de controle de drag & drop
let isDragging = false;
let startX, startY;


// 1. Lógica de Upload do Documento
document.getElementById('doc-upload').addEventListener('change', function(e) {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      document.getElementById('main-doc-preview').src = ev.target.result;
      document.getElementById('preview-actions-area').classList.remove('hidden');
    };
    reader.readAsDataURL(file);
  }
});

// 2. Lógica para Arrastar a Assinatura (Drag)
overlay.addEventListener('mousedown', (e) => {
  isDragging = true;
  startX = e.clientX - overlay.offsetLeft;
  startY = e.clientY - overlay.offsetTop;
  overlay.style.zIndex = 1000;
});

window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  // Calcula nova posição
  let newX = e.clientX - startX;
  let newY = e.clientY - startY;
  
  overlay.style.left = `${newX}px`;
  overlay.style.top = `${newY}px`;
});

window.addEventListener('mouseup', () => {
  isDragging = false;
});

function finalizarEnvio() {
    // 1. Captura os valores dos inputs reais da tela
    const nomeDocInput = document.getElementById('nome-salvamento');
    const emailDestInput = document.getElementById('email-destinatario');
    
    const nomeDoc = nomeDocInput.value.trim();
    const emailDest = emailDestInput.value.trim();

    // 2. Validações básicas
    if (!currentImageData) {
        alert('Por favor, carregue um documento primeiro.');
        return;
    }

    if (!nomeDoc || !emailDest) {
        alert('Preencha o nome do arquivo e o e-mail do destinatário.');
        return;
    }

    // 3. Gerenciar a tabela na aba "Início"
    const lista = document.getElementById('lista-documentos-salvos');
    const linhaVazia = document.getElementById('linha-vazia');
    
    if (linhaVazia) linhaVazia.remove(); // Remove o aviso de "Nenhum documento"

    const dataAtual = new Date().toLocaleDateString('pt-BR');

    // 4. Cria a nova linha com o layout da sua imagem
    const novaLinha = `
        <tr class="hover:bg-gray-50 transition-colors border-b">
            <td class="px-6 py-4 font-bold text-nexus-dark">${nomeDoc}</td>
            <td class="px-6 py-4">
                <span class="bg-green-100 text-green-700 px-2 py-1 rounded text-[10px] font-black uppercase">
                    ENVIADO PARA: ${emailDest}
                </span>
            </td>
            <td class="px-6 py-4 text-gray-400 font-medium">${dataAtual}</td>
        </tr>
    `;

    // 5. Insere no início da lista e limpa campos
    lista.insertAdjacentHTML('afterbegin', novaLinha);
    alert(`Documento "${nomeDoc}" salvo e enviado com sucesso!`);
    
    nomeDocInput.value = '';
    emailDestInput.value = '';

    // 6. Redireciona para a aba de Início para ver o resultado
    showTab('inicio');
}