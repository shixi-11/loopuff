# Loopuff

[简体中文](README.zh.md) · [繁體中文](README.zh-Hant.md) · [English](README.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · [Tiếng Việt](README.vi.md) · [Русский](README.ru.md) · [Українська](README.uk.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

ゲームを通してプログラミングと Tolang を学ぶ。

コードを読み、結果を予測し、書き換え、最後はひな形なしで新しい課題に挑戦します。

[shixilin.com/games/loopuff](https://shixilin.com/games/loopuff/ja/)

[金庫ミッション](https://shixilin.com/games/loopuff/ja/play/vault/)では、3つの仕掛けに挑戦できます。計算結果でロックを開け、名前を使い、信号を順番に送ります。新しいヒントで再挑戦でき、コードと3つのスタンプは保存されます。

[宇宙港の配送指令](https://shixilin.com/games/loopuff/ja/play/dispatch/): 条件分岐、ループ、関数、連携するメッセージで貨物を振り分けよう。新しいラウンドでは新しい配送データが届きます。

[銀行潜入](https://shixilin.com/games/loopuff/ja/play/heist/): 巡回を読み取り、ケースを持ち出す戦略を書こう。ひとつひとつの判断が、途切れずに続く進行を変えていきます。

## 現在のコード

13のミッションで、プログラミングの基礎から、Tolangの条件分岐、ループ、関数と返信、さらにメッセージと結合受信まで学びます。各ミッションには、予測、説明、修正、自力で取り組む課題があり、最初の4つでは、空のエディターから短いプログラムを自分で書いて実行します。コースとインターフェースは11言語に対応しています。プログラムは、完全なTolangコンパイラやTVMではなく、機能や実行範囲を制限した学習用インタープリターでローカルに実行されます。自力で取り組む課題では、実際の出力と、指定された概念がその出力の生成に使われているかを確認します。タイピングの速さは成績に影響しません。

独立課題では実行、出力、条件の達成を100点満点で採点します。修正して再提出でき、入力速度や見本との一致は得点に影響しません。

4つ目のミッションでは、プログラムの出力した数だけヘビが進みます。実行して止まった場所を見ながら、計算を変えて果物を目指します。

## 開発

```sh
npm test
npm run build
npm run dev
```

## 言語の規則

画面、教材、設問、ヒント、エラーは選択した言語で表示します。中国語簡体字では「环灵」、繁体字では「環靈」、その他の言語では Loopuff を使います。コードの識別子や記号は翻訳しません。アラビア語は右から左、コードは左から右に表示します。

## ライセンス

[PolyForm Noncommercial 1.0.0](LICENSE)

PolyForm Noncommercial 1.0.0。商用利用には別途書面による許可が必要です。

制作：Shixi Lin。
