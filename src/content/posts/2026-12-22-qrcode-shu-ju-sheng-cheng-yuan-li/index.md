---
title: "QRCode数据生成原理"
description: "二维码的版本、编码模式、字符计数、纠错码与交错区块：QRCode 数据生成过程梳理。"
date: 2026-12-22
type: tech
tags: ["QRCode", "编码原理"]
draft: false
---

二维码技术始于20世纪80年代末，发展至今，陆续出现了几百种二维码，其中常见的有`PDF417`、`QRCode`、`CodeOne`等20多种。

其中QRCode以其识读速度快、信息容量大、占用空间小、可靠性高等优势，使用最为广泛。而且，QRCode的标准开发，没有发明者专利权益的影响。

下面介绍QRCode的生成细节及原理。

## 基础知识
首先，QRCode一共有40个版本，从version 1到version 40，每增加一个version，就会增加4的尺寸，version 1是一个21x21的矩阵，version 2则为 25x25，公式是：

$$
(V - 1) \times 4 + 21
$$

其中，V为版本号。

下面用一张图介绍二维码的组成：
![二维码的组成：空白区、位置探测图形、分隔符、定位图形、校正图形、格式信息、版本信息与数据/纠错码字](./qrcode.png)

由编码区域和功能区域组成。其中，功能区域包含寻象图形，分隔符，定位图形和校正图形。

- 寻象图形
由三个回字形位置探测图形组成，分别位于左上，左下，和右上角，利用寻象图形，可以迅速且明确地确定位置和方向。
- 分隔符
  隔开寻象图形和编码区域的浅色模块。
- 定位图形
  作用是确定符号的密度和版本。
- 校正图形
  Version 2及以上才有，用于辅助定位。
- 格式信息：保存二维码的纠错级别，L、M、Q、H及编码方式等格式信息
- 版本信息：即上文中提到的Version信息，Version 7及以上的版本才有这块数据

## 数据编码
我们知道，二维码上只有一些深色和浅色方块，我们很容易想到利用二进制表示数据，深色代表1，浅色代表0。对原始数据进行一系列转换，最终，我们就能在二维码上表示出我们期望的信息了。

所谓的一系列转换，大致上为：将数据字符转换为位流，在数据序列后面假如终止符，将产生的位流分为每8位一个码字，必要时加入填充字符进行补齐。

### 编码模式
对源数据编码，我们需要一个数据的编码方式，QRCode支持如下编码：

- **数字编码（Numeric）**：0到9的数字。
- **字符编码（Alphanumeric）**：包括数字，大写字母，部分符号和空格共计45个字符，将其排列到一个字符索引表中，如下：

  | Char  | Value | Char  | Value | Char  | Value | Char  | Value | Char  | Value |
  | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
  |   0   |   0   |   1   |   1   |   2   |   2   |   3   |   3   |   4   |   4   |
  |   5   |   5   |   6   |   6   |   7   |   7   |   8   |   8   |   9   |   9   |
  |   A   |  10   |   B   |  11   |   C   |  12   |   D   |  13   |   E   |  14   |
  |   F   |  15   |   G   |  16   |   H   |  17   |   I   |  18   |   J   |  19   |
  |   K   |  20   |   L   |  21   |   M   |  22   |   N   |  23   |   O   |  24   |
  |   P   |  25   |   Q   |  26   |   R   |  27   |   S   |  28   |   T   |  29   |
  |   U   |  30   |   V   |  31   |   W   |  32   |   X   |  33   |   Y   |  34   |
  |   Z   |  35   |  SP   |  36   |   $   |  37   |   %   |  38   |   *   |  39   |
  |   +   |  40   |   -   |  41   |   .   |  42   |   /   |  43   |   :   |  44   |

- **字节编码（bytecode）**：ISO-8859-1字符
- **日文编码（kanji）**：双字节编码，也可用于中文编码，日文的编码减去0x8140即为中文。
- **ECI（Extended Channel Interpretation）**：为了支持更多的字符集而添加的扩展解释，是可选部分，有的扫描器并不支持。（可选）
- **结构链接(Structured Append)**：用于混合编码，即同时包含多种编码格式。（可选）
- **FNC1**：用于特殊行业的编码方式。

下面是各种编码模式的的编号，它会被记录在二维码的`格式信息`中。

|            Mode            |                       Indicator                       |
| :------------------------: | :---------------------------------------------------: |
|            ECI             |                       **0111**                        |
|          Numeric           |                       **0001**                        |
|        Alphanumeric        |                       **0010**                        |
|         8-bit Byte         |                       **0100**                        |
|           Kanji            |                       **1000**                        |
|     Structured Append      |                       **0011**                        |
|            FNC1            | **0101**(First position)<br>**1001**(Second position) |
| Terminator(End of Message) |                       **0000**                        |

### 字符计数指示符
源字符串的字符个数，放在编码模式之后。另外，字符计数指示符有特定位长，取决于Version和Mode。

| Version  | Numeric | Alphanumeric | 8-bit Byte | Kanji |
| :------: | :-----: | :----------: | :--------: | :---: |
|  1 to 9  |   10    |      9       |     8      |   8   |
| 10 to 26 |   12    |      11      |     16     |  10   |
| 27 to 40 |   14    |      13      |     16     |  12   |

具体操作是将字符串长度以二进制表示，如果位数不够，则前面补0。

如`HELLO WORLD`的长度为11，二进制表示为：1011。则Version 1下，位长应该为 0 0000 1011

### 版本、纠错级别确定
首先从源字符串即可知道应该使用哪种编码方式，这个不必讨论。对于纠错级别而言，由于不同版本的数据容量是不一样的，所以在设定纠错级别之后，需要找到最小能够容纳所有数据的二维码版本。

举例来说，假设我们需要编码`HELLO WORLD`，其包含11个字符，用`Alphanumeric Mode`编码即可，如果设定纠错级别为Q，Version 1的`Alphanumeric Mode - Q`可以容纳16个字符，所以用Version 1即可，假如纠错级别是H，由于Version 1只能容纳10个字符，这时就得使用Version 2了。关于各版本的容量可以到[这里](https://www.thonky.com/qr-code-tutorial/character-capacities)查表。

### 字符串编码
对字符串进行编码，以`HELLO WORLD`为例，使用字符编码，设定纠错级别为Q，版本号选择1。那么，编码步骤如下

1. 将字符两两分组，得到：(H,E)、(L,L)、(O, )、(W,O)、(R,L)、(D)
2. 从索引表中找到对应的value，即(17,14)、 (21,21)、(24,36)、(32,24)、(27,21)、(13)
3. 对每组数字，以45进制表示，再转换为长度11的二进制串，长度不足11位则前面补0，最后一组如果是单身狗，则用6位二进制表示即可。如：(17, 14) => 17 * 45 + 14 = 779 => 1100001011。最终得到结果：
   `01100001011 01111000110 10001011100 10110111000 10011010100 001101`
4. 追加到模式和计数之后，得到：
   `0010 000001011 01100001011 01111000110 10001011100 10110111000 10011010100 001101`

### 补齐
在给定版本和纠错级别后，，源数据的编码结果是一个固定长度的二进制串。具体看[这里](https://www.thonky.com/qr-code-tutorial/error-correction-table)。如果在上一步的结果没有达到这个长度，则需要进行补齐操作。

还是用`HELLO WORLD`举例。设定版本为1，纠错级别为Q即`1-Q`，查表我们知道，`1-Q`的结果长度为13个字节，即 $13 \times 8 = 104$ 位。

而上一步对`HELLO WORLD`编码得到的结果只有74位，所以需要补齐。

补齐有以下几个步骤：

1. 末尾追加最多四个`0`的终止符，如例子中长度需104位，但编码只有74位，则添加`0000`，如果编码长度为102位，则仅需添加`00`即可。
2. 上步结束后，如果编码长度不为8的整数倍，则填充若干个0以使其长度满足8的整数倍。
3. 如果长度仍没有达到目标，则循环添加固定的补齐码：`11101100`和`00010001`，直到满足长度。如上面：74 + 4（终止符）+ 2（补齐8位）= 80，104 - 80 = 24，仍需补3个补齐码，即：11101100 00010001 11101100

以上即`HELLO WORLD`的源数据编码，重新梳理一下结果：

| 模式  |   计数    |                                数据                                | 终止符 | 8位补齐 |           补齐码           |
| :---: | :-------: | :----------------------------------------------------------------: | :----: | :-----: | :------------------------: |
| 0010  | 000001011 | 01100001011 01111000110 10001011100 10110111000 10011010100 001101 |  0000  |   00    | 11101100 00010001 11101100 |

### 纠错
这个属实复杂，使用的是[里德-所罗门(Reed-Solomon)纠错算法](https://research.swtch.com/field)。

纠错码字可以纠正两种类型的错误，拒读错误（错误码字位置已知）和替代错误（错误码字位置未知）。一个拒读错误是一个没扫描到或无法译码的符号字符，一个替代错误是错误译码的符号字符。由于QR码是矩阵型符号，如果一个缺陷使深色模块变成浅色模块或将浅色模块变成深色模块，将符号字符错误地译码为表面上有效，但却是另一个不同的码字。这种数据替代错误需要两个纠错码字来纠正。

#### 纠错码生成
将数据码字（必要时包括填充码字在内）按照[纠错表](https://www.thonky.com/qr-code-tutorial/error-correction-table)分为相应数量的块，每一块分别计算出纠错码字并添加到数据码字后。

QR码的多项式算法用位的模2算法和字节的模100011101算法。这是GF(256)以100011101表示主模块多项式：$X^8+X^4+X^3+X^2+1$。

数据码字为多项式各项的系数，第一个数据码字为最高次项的系数，最低次项的系数是第一个纠错码字前的最后一个数据码字。

纠错码字是数据码字被纠错码多项式 $g(x)$ 除得的余数。余数的最高次项系数为第一个纠错码字，最低次项系数为最后一个纠错码字，也是整个块的最后一个码字。

这个步骤一开始属实给我干懵了，下面我尝试解释一下，是在解释不通，那就算了QAQ。

简单来讲就是，按照[纠错表](https://www.thonky.com/qr-code-tutorial/error-correction-table)将数据码字分块，为每一块分别计算出纠错码字并添加到数据码字后。

那么纠错码字如何计算呢？

首先要做的是分块，纠错表中列出了对应级别的数据码字应该分为多少组(最多是两组)，每个组有多少块，每个块包含多少个码字，我们只需要按照纠错表来分就好了。

在上面的`HELLO WORLD`例子中，我们用的是`1-Q`，也就是Version 1，纠错级别Q，按照纠错表，它只有一个组，组里只有1个块，每个块是13个码字：
![1-Q 的纠错参数：总码字 13、每块纠错码字 13、1 个块、每块 13 个数据码字](./1-q-blocks.png)

低版本的码字比较短，一般都是只分一组一块，实际上多块或者两组的情况会比较多，比如`5-Q`，他有62个码字，分两组，每组两块，组1每块15码字，组2每块16个码字，合：$15 \times 2 + 16 \times 2 = 62$

分完块之后要对单个块计算纠错码字。纠错码字为**消息多项式**被**纠错码多项式**除得的余数多项式的系数。

其中，消息多项式的构造很简单，数据码字为多项式各项的系数：

在`1-Q`的`HELLO WORLD`例子中，二进制太长，我们转为10进制，即：`32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236`，那么，消息多项式为：

$$
\begin{aligned}
&32X^{12} + 91X^{11} + 11X^{10} + 120X^9 + 209X^8 + 114X^7 + 220X^6 \\
&\quad + 77X^5 + 67X^4 + 64X^3 + 236X^2 + 17X + 236
\end{aligned}
$$

然后是纠错码多项式，称为**生成器多项式(Generator Polynomial)**，*PS.咱也不知道别人是不是这么翻译的哈*

它是由 $(x - \alpha^0)\cdots(x - \alpha^{n-1})$ 相乘得到，其中n为须生成的纠错码数量。同样，查表可知，`1-Q`的纠错码数量为13，$\alpha$ 的值是2

那么，`1-Q`的`HELLO WORLD`的生成器多项式为：

$$
(x - \alpha^0)(x - \alpha^1)\cdots(x - \alpha^{12})
$$

十几个多项式相乘，有点长，先从简单的一步一步来计算。不过在开始之前，需要先知道一些知识点。

1. GF(256)包含0-255的数字，其本质上是循环的，如果一个数大于255，则使用模运算来得到在GF(256)中的数字。其负数与正数有相同的值，即 $-n = n$。这意味着在伽罗华域中加法和减法是一回事，而且由于是模2运算，所以实际上和异或运算相同。
2. QRCode规范中，要使用100011101（十进制为285）进行取模，也就是说，当数字大于255时，应该与285进行异或。  
   例如：$2^8 = 256 \oplus 285 = 29$  
   另外，当继续到 $2^9$ 时，直接用其值512与285进行异或的话，会得到过大的值，所以应该吧 $2^9$ 换算为 $2^8 \times 2$，计算出 $2^8$ 的值后再乘2，即：  
   $2^9 = 2^8 \times 2 = 29 \times 2 = 58$  
   这些也都可以直接[查表](https://www.thonky.com/qr-code-tutorial/log-antilog-table)，不用进行计算。

明白了这一点，那么我们可以进行下一步。由于x的系数是1，$\alpha^0$也是1，为了将乘法计算变成同底的指数加法，可以变成：

$$
\begin{aligned}
&(x - \alpha^0)(x - \alpha^1) \\
={}&(\alpha^0 x - \alpha^0)(\alpha^0 x - \alpha^1) \\
={}&(\alpha^0 x^1 \cdot \alpha^0 x^1) + (\alpha^0 x^0 \cdot \alpha^0 x^1) + (\alpha^0 x^1 \cdot \alpha^1 x^0) + (\alpha^0 x^0 \cdot \alpha^1 x^0) \\
={}&(\alpha^{0+0} x^{1+1}) + (\alpha^{0+0} x^{0+1}) + (\alpha^{0+1} x^{1+0}) + (\alpha^{0+1} x^{0+0}) \\
={}&\alpha^0 x^2 + (\alpha^0 + \alpha^1)x^1 + \alpha^1 x^0 \\
={}&x^2 + 3x + 2
\end{aligned}
$$

查表可以得到：

$$
\alpha^0 x^2 + \alpha^{25} x^1 + \alpha^1 x^0
$$

这就是两个纠错码字的生成多项式，同样的，三个纠错字的生成多项式为：

$$
(\alpha^0 x^2 + \alpha^{25} x^1 + \alpha^1 x^0)(\alpha^0 x^1 + \alpha^2 x^0)
$$

经过类似步骤，得到：

$$
\alpha^0 x^3 + \alpha^{198} x^2 + \alpha^{199} x^1 + \alpha^3 x^0
$$

重复以上步骤，最后得到13个纠错码字的生成器多项式为：

开玩笑的，太长了，我根本没算。

直接拿[这里](https://www.thonky.com/qr-code-tutorial/error-correction-coding)的例子说吧。

下面是`1-M`的生成器多项式，需要10个纠错码字：

$$
\begin{aligned}
&x^{10} + \alpha^{251} x^9 + \alpha^{67} x^8 + \alpha^{46} x^7 + \alpha^{61} x^6 + \alpha^{118} x^5 \\
&\quad + \alpha^{70} x^4 + \alpha^{64} x^3 + \alpha^{94} x^2 + \alpha^{32} x + \alpha^{45}
\end{aligned}
$$

真的很长。。。。

前面我们说过，纠错码字是消息多项式除以生成多项式所得余数的系数，所以我们需要做多项式除法。

因为我没算13个纠错码字的生成器多项式，直接用了别人算好的10个纠错码字的，所以消息多项式也得符合`1-M`的长度。它要求数据码字的长度为16，好在`HELLO WORLD`是需要补齐码的，所以我们从之前的`1-Q`的数据码字中补几个236，17就可以写出`1-M`的`HELLO WORLD`的消息多项式了。

消息多项式为：

$$
\begin{aligned}
&32x^{15} + 91x^{14} + 11x^{13} + 120x^{12} + 209x^{11} + 114x^{10} + 220x^9 + 77x^8 \\
&\quad + 67x^7 + 64x^6 + 236x^5 + 17x^4 + 236x^3 + 17x^2 + 236x^1 + 17
\end{aligned}
$$

为了保证指数在除法过程中不会太小，所以将消息多项式乘以 $x^n$，n为所需纠错码字的数量，即10。

$$
\begin{aligned}
&32x^{25} + 91x^{24} + 11x^{23} + 120x^{22} + 209x^{21} + 114x^{20} + 220x^{19} + 77x^{18} \\
&\quad + 67x^{17} + 64x^{16} + 236x^{15} + 17x^{14} + 236x^{13} + 17x^{12} + 236x^{11} + 17x^{10}
\end{aligned}
$$

生成多项式的最高次应该与消息多项式相同，所以乘以 $x^{15}$，得到：

$$
\begin{aligned}
&\alpha^0 x^{25} + \alpha^{251} x^{24} + \alpha^{67} x^{23} + \alpha^{46} x^{22} + \alpha^{61} x^{21} + \alpha^{118} x^{20} \\
&\quad + \alpha^{70} x^{19} + \alpha^{64} x^{18} + \alpha^{94} x^{17} + \alpha^{32} x^{16} + \alpha^{45} x^{15}
\end{aligned}
$$

接下来再对其最高次的系数，即32，所以生成多项式再乘以32，同时为了便于计算，将32转变为 $\alpha^n$ 的形式，查表得到32为 $\alpha^5$，得到结果后与消息多项式进行异或（因为GF(256)上异或与加减相同），即：

$$
\begin{aligned}
&(32 \oplus 32)x^{25} + (91 \oplus 2)x^{24} + (11 \oplus 101)x^{23} + (120 \oplus 10)x^{22} \\
&\quad + (209 \oplus 97)x^{21} + (114 \oplus 197)x^{20} + (220 \oplus 15)x^{19} + (77 \oplus 47)x^{18} \\
&\quad + (67 \oplus 134)x^{17} + (64 \oplus 74)x^{16} + (236 \oplus 5)x^{15} + (17 \oplus 0)x^{14} \\
&\quad + (236 \oplus 0)x^{13} + (17 \oplus 0)x^{12} + (236 \oplus 0)x^{11} + (17 \oplus 0)x^{10}
\end{aligned}
$$

计算后丢掉0项可得：

$$
\begin{aligned}
&89x^{24} + 110x^{23} + 114x^{22} + 176x^{21} + 183x^{20} + 211x^{19} + 98x^{18} + 197x^{17} \\
&\quad + 10x^{16} + 233x^{15} + 17x^{14} + 236x^{13} + 17x^{12} + 236x^{11} + 17x^{10}
\end{aligned}
$$

重复上述步骤m次，m为消息多项式的项数，本例中即16，最后得到余数：

$$
\begin{aligned}
&196x^9 + 35x^8 + 39x^7 + 119x^6 + 235x^5 \\
&\quad + 215x^4 + 231x^3 + 226x^2 + 93x^1 + 23
\end{aligned}
$$

其中，纠错码字为余数各项的项数：

$$
196 \quad 35 \quad 39 \quad 119 \quad 235 \quad 215 \quad 231 \quad 226 \quad 93 \quad 23
$$

### 构造最终消息
最终的消息有数据码字和纠错码字交织组成，对于较小的二维码，只有一组一块数据码字，也就只有一组纠错码字，所以不需要交织，直接把纠错码字放到数据码字后即可。

但是对于较大的二维码，其数据码字有多组多块，则需要交错区块。

#### 交错区块

1. 从第一组第一块开始，取第一个数据码字
2. 取第一组第二块的（如果有的话）第一个数据码字
3. 第一组每个块都取了之后，如果第二组有数据块，就取第二组。
4. 第二组每一个块都取了之后，回到第一组第一块，取第二个数据码字。
5. 重复直到取完所有码字。

如此，数据码字就交织完成，再按相同的方式，取第一组第一块的第一个纠错码字，直到用完为止。

这样数据就准备完了。

后续还有将数据放置到矩阵中的步骤，留待日后吧！

## 附录
一些代码。

#### 对数-反对数表
```kotlin
val antiLogTable by lazy {
    IntArray(256).also {
        for (i in it.indices) {
            if (i == 0) it[i] = 1
            else {
                val x = it[i - 1] * 2
                if (x < 256) it[i] = x
                else it[i] = x xor 285
            }
        }
    }
}

val logTable by lazy {
    IntArray(256).also {
        antiLogTable.forEachIndexed { index, i ->
            it[i] = index % 255
        }
    }
}
```

#### 补齐
```kotlin
private fun getMakeupCode(dataSize: Int): ByteArray {
    val messageSize = getMessageSize()
    val lackDataLength = messageSize - dataSize
    val byteArray = ByteArray(lackDataLength) { 0 }
    var lack = lackDataLength
    if (lack >= 4) {
        lack -= 4
    }
    for (i in 0 until (lack % 8)) {
        lack -= 1
    }
    for (i in 0 until (lack / 8)) {
        val makeupCode = MAKEUP_CODE[i % 2].toBits(8)
        for (j in 0 until 8) {
            byteArray[j + i * 8 + (lackDataLength - lack)] = makeupCode[j]
        }
    }
    return byteArray
}
```

#### 多项式乘法
```kotlin
private fun polyMulti(fx: IntArray, gx: IntArray): IntArray {
    val result = IntArray(fx.size + gx.size - 1) { -1 }
    for (i in fx.indices) {
        for (j in gx.indices) {
            val cur = result[i + j]
            val new = if (fx[i] + gx[j] > 255) (fx[i] + gx[j]) % 255 else (fx[i] + gx[j])
            when (cur) {
                -1 -> {
                    result[i + j] = new
                }
                else -> {
                    val atlCur = antiLogTable[cur]
                    val atlNew = antiLogTable[new]
                    val n = atlCur xor atlNew
                    val l = logTable[n]
                    result[i + j] = l
                }
            }
        }
    }
    return result
}
```

#### 生成多项式
```kotlin
private fun generatorPoly(x: Int): IntArray {
    var poly = intArrayOf(0, 0)
    for (i in 1 until x) {
        poly = polyMulti(poly, intArrayOf(0, i))
    }
    return poly
}
```

#### 多项式除法
其中：

- 由于多项式系数均为以2为底的指数函数曲线上的点，因此不存在为`0`的情况，因此`0`表示不存在的项。
- `antiLogTable[(logTable[it] + logTable[newDived[0]]) % 255]`将真数乘法转换为对数加法，再对255取余后重新转换为真数。

```kotlin
private fun polyDiv(dived: IntArray, div: IntArray): IntArray {
    val max = max(dived.size, div.size)
    val newDived = IntArray(max) {
        if (it in dived.indices) dived[it]
        else 0
    }
    val newDiv = IntArray(max) {
        if (it in div.indices) div[it]
        else 0
    }
    return newDiv.map { if (it > 0) antiLogTable[(logTable[it] + logTable[newDived[0]]) % 255] else it }
        .mapIndexed { index, i -> i xor newDived[index] }
        .subList(1, newDiv.size)
        .toIntArray()
}
```

#### 纠错码计算
重复消去消息多项式前导项，直到原消息多项式的所有项都被消去，得到的即为余数多项式，其系数即纠错码字

```kotlin
private fun calcEc(dived: IntArray, div: IntArray, ecLen: Int): IntArray {

    var remainder: IntArray = dived
    for (i in dived.indices) {
        remainder = polyDiv(remainder, div)
    }
    return remainder.take(ecLen).toIntArray()
}
```
