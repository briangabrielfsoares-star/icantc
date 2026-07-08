# ICANT — Streetwear Store

Projeto pronto para rodar com React + Vite. Tem home premium, shop, drops, archive, carrinho lateral, Monte Seu Outfit, pétalas caindo, camisa animada com efeito de vento, sons de interface e painel admin para cadastrar produtos.

## Rodar localmente

```bash
npm install
npm run dev
```

Abra o link que aparecer no terminal.

## Admin

Acesse `/admin`, `/#/admin` ou clique em **Admin** no menu.

Modo atual:
- PIN padrão: `icant031`
- Para trocar, crie `.env.local` baseado no `.env.example` e defina `VITE_ADMIN_PIN=seuPin`.
- Os produtos ficam salvos no `localStorage` do navegador.
- Você pode cadastrar produto por produto ou importar uma lista JSON no admin.

## Importação em massa

No painel admin, cole uma lista JSON assim:

```json
[
  {
    "name": "ICANT Floral Tee",
    "price": 159.9,
    "category": "Camisas",
    "color": "Preto",
    "sizes": ["P", "M", "G", "GG"],
    "stock": 10,
    "drop": "Midnight Bloom",
    "description": "Camiseta premium ICANT.",
    "image": "/assets/floral-tee.svg",
    "outfitImage": "/assets/floral-tee.svg",
    "featured": true,
    "active": true
  }
]
```

## Produção real

Este pacote está pronto para visual, demo, portfólio e primeira validação. Para uma loja real publicada com admin funcionando para todos os visitantes/dispositivos, conecte um backend, de preferência Firebase Firestore + Storage + Auth.

Importante: PIN no front-end não é segurança real. Para vender de verdade, use autenticação de admin e regras no banco liberando escrita só para você.

## Deploy na Vercel

1. Suba este projeto no GitHub.
2. Importe o repositório na Vercel.
3. Configure `VITE_ADMIN_PIN` nas variáveis de ambiente, se quiser trocar o PIN.
4. Deploy.

## Estrutura

- `src/App.jsx`: páginas, admin, carrinho, outfit builder.
- `src/styles.css`: visual premium, pétalas, vento, responsivo e microanimações.
- `src/lib/store.js`: cadastro local dos produtos.
- `public/assets`: imagens placeholder editáveis.
