<div align="center">

# 🛒 Compras Mensal

**Aplicativo web (PWA) colaborativo para gestão de compras de supermercado em tempo real.**

[![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![PWA](https://img.shields.io/badge/PWA-Mobile--First-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](https://web.dev/progressive-web-apps/)
[![Google AI Studio](https://img.shields.io/badge/Built%20with-Google%20AI%20Studio-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://aistudio.google.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)](LICENSE)

</div>

---

## 📌 Sobre o Projeto

O **Compras Mensal** nasceu de um problema real do dia a dia: eliminar o retrabalho de reescrever listas de supermercado no papel todo mês e otimizar a comunicação entre quem organiza a despensa e quem vai às compras.

Inspirado na simplicidade visual do **Google Keep**, o aplicativo permite manter uma lista base organizada por setores do mercado, sincronizar alterações instantaneamente entre dois dispositivos e notificar automaticamente quando a lista está pronta para compra — tudo sem a necessidade de publicação em lojas de aplicativos.

---

## ✨ Principais Funcionalidades

- **🗂️ Organização Inteligente por Setores:** Categorização pré-definida e expansível (*Mantimento*, *Produto de higiene*, *Produto de limpeza* e *Frios / Açougue / Hortifrúti*).
- **⚡ Sincronização em Tempo Real:** Integração com **Firebase Firestore** para que marcações, adições e conclusões reflitam instantaneamente nos dispositivos da casa.
- **👥 Fluxo de Dois Perfis (Esposa / Marido):**
  - **Modo Planejamento:** Seleção rápida dos itens em falta e cadastro de novos produtos/quantidades.
  - **Modo Mercado:** Visualização focada apenas nos itens selecionados, organizados por corredor para agilizar a coleta no carrinho.
- **🔔 Aviso de Lista Pronta:** Ao finalizar a seleção, o app altera o status da lista e exibe um aviso de destaque em tempo real para quem vai comprar, além de oferecer atalhos rápidos para envio via **WhatsApp** e **e-mail**.
- **🔄 Reset Mensal Inteligente:** O botão **"Concluir compra"** (com confirmação de segurança) desmarca todos os itens adquiridos e retorna o ciclo para planejamento, **preservando intacto** todo o histórico de itens cadastrados para o mês seguinte.
- **📱 Experiência Nativa (PWA):** Interface *mobile-first* instalável diretamente na tela inicial do Android e iOS em tela cheia.

---

## 🏗️ Arquitetura e Fluxo de Dados

```mermaid
flowchart LR
    A[Esposa / Planejamento] -->|Marca itens e finaliza| B[(Firebase Firestore)]
    B -->|Sync em tempo real| C[Marido / Modo Mercado]
    C -->|Notificação visual / WhatsApp| C
    C -->|Concluir compra| B
    B -->|Reset de checks sem apagar base| A
