# 🎨 NOVÝ DIZAJN: Product Edit Page

## 📱 MOBILNÁ VERZIA (do 768px)
```
┌─────────────────────────────────┐
│ [←] Upraviť produkt             │
│ 🔥 Elegantné večerné šaty       │
├─────────────────────────────────┤
│ [📝 Základné] [🎬 Médiá] [💰]   │
│                                 │
│ ┌─ ZÁKLADNÉ INFORMÁCIE ───────┐ │
│ │ Názov: [_______________]    │ │
│ │ Cena:  [____] EUR          │ │
│ │ Popis: [_______________]    │ │
│ │ Sklad: [____] ks            │ │
│ └─────────────────────────────┘ │
│                                 │
│ ┌─ RÝCHLE AKCIE ─────────────┐  │
│ │ [🎯 Aktivovať] [💰 Cena]    │  │
│ │ [📦 Sklad] [🎨 Duplikovať]  │  │
│ └─────────────────────────────┘  │
│                                 │
│ [💾 Uložiť] [👁️ Náhľad]         │
└─────────────────────────────────┘
```

## 💻 DESKTOP VERZIA (nad 768px)
```
┌────────────────────────────────────────────────────────────────────┐
│ [←] Upraviť produkt                                                │
│ 🔥 Elegantné večerné šaty                                          │
├────────────────────────────────────────────────────────────────────┤
│ [📝 Základné] [🎬 Médiá] [💰 Ceny] [🚀 SEO] [👁️ Náhľad] [📊]      │
│                                                                    │
│ ┌─ HLAVNÝ OBSAH ─────────────────┐ ┌─ PANEL AKCIÍ ─────────────┐   │
│ │                               │ │                           │   │
│ │ ┌─ ZÁKLADNÉ INFO ───────────┐ │ │ ┌─ RÝCHLE AKCIE ─────────┐ │   │
│ │ │ Názov: [______________]   │ │ │ │ 🎯 Status produktu     │ │   │
│ │ │ Ref:   [______________]   │ │ │ │ [Aktívny] [Neaktívny]  │ │   │
│ │ │                          │ │ │ │                       │ │   │
│ │ │ Popis:                   │ │ │ │ 💰 Cena & Sklad      │ │   │
│ │ │ [____________________]   │ │ │ │ Cena: [____] EUR      │ │   │
│ │ │ [____________________]   │ │ │ │ Sklad: [___] ks       │ │   │
│ │ │ [____________________]   │ │ │ │ [Aktualizovať]        │ │   │
│ │ └─────────────────────────┘ │ │ │                       │ │   │
│ │                             │ │ │ 📦 Akcie produktu     │ │   │
│ │ ┌─ DODATOČNÉ INFO ───────┐   │ │ │ [🎨 Duplikovať]       │ │   │
│ │ │ Hmotnosť: [____] kg    │   │ │ │ [📋 Kopírovať]        │ │   │
│ │ │ Rozmery:  [_] x [_]    │   │ │ │ [🗑️ Vymazať]         │ │   │
│ │ │ Kategória: [_______]   │   │ │ │                       │ │   │
│ │ └───────────────────────┘   │ │ │ 📊 Štatistiky         │ │   │
│ │                             │ │ │ Zobrazenia: 1,234     │ │   │
│ │                             │ │ │ Predaje: 56           │ │   │
│ │                             │ │ │ Rating: ⭐⭐⭐⭐⭐      │ │   │
│ │                             │ │ └─────────────────────┘ │   │
│ │                             │ │                         │   │
│ └─────────────────────────────┘ └─────────────────────────┘   │
│                                                                │
│ [💾 Uložiť zmeny] [👁️ Náhľad] [📄 Export] [🔄 Reset]          │
└────────────────────────────────────────────────────────────────────┘
```

## 🎯 KĽÚČOVÉ ZMENY

### 1. BULK OPS → RÝCHLE AKCIE
- ✅ Presunté do Basic tabu
- ✅ Pôsobia len na aktuálny produkt  
- ✅ Rýchle toggle buttony
- ✅ Okamžité akcie bez modálov

### 2. RESPONSIVE LAYOUT
- 📱 **Mobil**: Vertikálne, kompaktné
- 💻 **Desktop**: Dvoj-stĺpcové, akcije vpravo

### 3. UX ZLEPŠENIA
- 🚀 **Rýchlejšie akcie**: 1 klik namiesto 3
- 📊 **Live štatistiky**: viditeľné vždy
- 🎯 **Fokus na produkt**: všetko o aktuálnom produkte
- ⚡ **Instant feedback**: okamžité zmeny

### 4. ORGANIZÁCIA ZÁKLADNEJ ZÁLOŽKY
```
┌─ ZÁKLADNÉ ─────────────────────────────────┐
│                                           │
│ [ĽAVÁ STRANA - 8/12 cols]                 │
│ • Základné informácie (názov, popis...)   │
│ • Dodatočné polia (hmotnosť, rozmery...)  │
│                                           │
│ [PRAVÁ STRANA - 4/12 cols]                │
│ • Rýchle akcie (status, cena, sklad)      │  
│ • Operácie produktu (duplikovať, zmazať)  │
│ • Live štatistiky & náhľad                │
│                                           │
└───────────────────────────────────────────┘
```

Páči sa ti tento dizajn? Mám pokračovať s implementáciou?