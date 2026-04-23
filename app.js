class TaylorSeriesVisualizer {
    constructor() {
        this.canvas = document.getElementById('graphCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.setupCanvas();
        this.bindEvents();
        this.isAnimating = false;
        this.animationInterval = null;
        
        this.updateGraph();
    }
    
    setupCanvas() {
        const rect = this.canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        this.ctx.scale(dpr, dpr);
        
        this.canvasWidth = rect.width;
        this.canvasHeight = rect.height;
    }
    
    bindEvents() {
        document.getElementById('updateBtn').addEventListener('click', () => {
            this.stopAnimation();
            this.updateGraph();
        });
        
        document.getElementById('animateBtn').addEventListener('click', () => {
            this.toggleAnimation();
        });
        
        document.getElementById('resetBtn').addEventListener('click', () => {
            this.stopAnimation();
            this.resetDefaults();
        });
        
        document.getElementById('order').addEventListener('input', (e) => {
            document.querySelector('.order-value').textContent = e.target.value;
        });
        
        document.getElementById('order').addEventListener('change', () => {
            this.stopAnimation();
            this.updateGraph();
        });
        
        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.getElementById('functionInput').value = btn.dataset.func;
                this.stopAnimation();
                this.updateGraph();
            });
        });
        
        window.addEventListener('resize', () => {
            this.setupCanvas();
            this.updateGraph();
        });
        
        ['expandPoint', 'xMin', 'xMax', 'yMin', 'yMax'].forEach(id => {
            document.getElementById(id).addEventListener('change', () => {
                this.stopAnimation();
                this.updateGraph();
            });
        });
    }
    
    parseFunction(funcStr) {
        try {
            let expression = funcStr.trim();
            
            console.log('原始输入:', expression);
            
            expression = this.convertFullWidthToHalfWidth(expression);
            console.log('全角转半角后:', expression);
            
            expression = expression.replace(/pi/gi, 'Math.PI');
            
            expression = this.processExponential(expression);
            console.log('处理e^后:', expression);
            
            expression = expression.replace(/\^/g, '**');
            console.log('替换^为**后:', expression);
            
            expression = expression.replace(/(?<!Math\.)sin\s*\(/gi, 'Math.sin(');
            expression = expression.replace(/(?<!Math\.)cos\s*\(/gi, 'Math.cos(');
            expression = expression.replace(/(?<!Math\.)tan\s*\(/gi, 'Math.tan(');
            expression = expression.replace(/(?<!Math\.)asin\s*\(/gi, 'Math.asin(');
            expression = expression.replace(/(?<!Math\.)acos\s*\(/gi, 'Math.acos(');
            expression = expression.replace(/(?<!Math\.)atan\s*\(/gi, 'Math.atan(');
            expression = expression.replace(/(?<!Math\.)ln\s*\(/gi, 'Math.log(');
            expression = expression.replace(/(?<!Math\.)log\s*\(/gi, 'Math.log10(');
            expression = expression.replace(/(?<!Math\.)sqrt\s*\(/gi, 'Math.sqrt(');
            expression = expression.replace(/(?<!Math\.)abs\s*\(/gi, 'Math.abs(');
            expression = expression.replace(/(?<!Math\.)exp\s*\(/gi, 'Math.exp(');
            
            expression = expression.replace(/(?<!Math\.)\bsin\b(?!\s*\()/gi, 'Math.sin(x)');
            expression = expression.replace(/(?<!Math\.)\bcos\b(?!\s*\()/gi, 'Math.cos(x)');
            expression = expression.replace(/(?<!Math\.)\btan\b(?!\s*\()/gi, 'Math.tan(x)');
            expression = expression.replace(/(?<!Math\.)\bln\b(?!\s*\()/gi, 'Math.log(x)');
            expression = expression.replace(/(?<!Math\.)\bsqrt\b(?!\s*\()/gi, 'Math.sqrt(x)');
            expression = expression.replace(/(?<!Math\.)\bexp\b(?!\s*\()/gi, 'Math.exp(x)');
            
            console.log('最终解析后的表达式:', expression);
            
            return new Function('x', `return ${expression};`);
        } catch (error) {
            console.error('函数解析错误:', error);
            return null;
        }
    }
    
    convertFullWidthToHalfWidth(str) {
        return str.replace(/[\uff01-\uff5e]/g, function(ch) {
            return String.fromCharCode(ch.charCodeAt(0) - 0xfee0);
        }).replace(/\u3000/g, ' ')
          .replace(/（/g, '(')
          .replace(/）/g, ')')
          .replace(/［/g, '[')
          .replace(/］/g, ']')
          .replace(/｛/g, '{')
          .replace(/｝/g, '}')
          .replace(/＋/g, '+')
          .replace(/－/g, '-')
          .replace(/×/g, '*')
          .replace(/÷/g, '/')
          .replace(/＝/g, '=')
          .replace(/＾/g, '^')
          .replace(/，/g, ',')
          .replace(/．/g, '.');
    }
    
    processExponential(str) {
        let result = str;
        
        result = result.replace(/(^|[^a-zA-Z0-9])e\^\(/gi, 
            function(match, prefix) {
                return (prefix || '') + 'Math.E**(';
            });
        
        result = result.replace(/(^|[^a-zA-Z0-9])e\^x($|[^a-zA-Z0-9(])/gi, 
            function(match, prefix, suffix) {
                return (prefix || '') + 'Math.E**x' + (suffix || '');
            });
        
        result = result.replace(/(^|[^a-zA-Z0-9])e\^([a-zA-Z0-9_]+)/gi, 
            function(match, prefix, exponent) {
                return (prefix || '') + 'Math.E**(' + exponent + ')';
            });
        
        return result;
    }
    
    recognizeFunction(funcStr) {
        let normalized = funcStr.trim();
        normalized = this.convertFullWidthToHalfWidth(normalized);
        normalized = normalized.toLowerCase().replace(/\s+/g, '');
        
        console.log('识别函数，原始:', funcStr, '归一化:', normalized);
        
        if (normalized.includes('e^x') || normalized.includes('exp(x)') || normalized.includes('math.exp(x)') || normalized.includes('math.e**x')) {
            if (normalized === 'e^x' || normalized === 'exp(x)' || normalized === 'math.exp(x)' || normalized === 'math.e**x') {
                console.log('识别到: exp');
                return 'exp';
            }
        }
        
        if (normalized === '2^x' || normalized === 'math.pow(2,x)' || normalized === '2**x') {
            console.log('识别到: pow2');
            return 'pow2';
        }
        
        if (normalized === 'a^x') {
            return 'powA';
        }
        
        if (normalized === 'sin(x)' || normalized === 'math.sin(x)') {
            return 'sin';
        }
        
        if (normalized === 'cos(x)' || normalized === 'math.cos(x)') {
            return 'cos';
        }
        
        if (normalized === 'ln(1+x)' || normalized === 'math.log(1+x)') {
            return 'ln1plusx';
        }
        
        if (normalized === 'ln(x)' || normalized === 'math.log(x)') {
            return 'lnx';
        }
        
        if (normalized === '1/(1-x)') {
            return 'geometric';
        }
        
        if (normalized === '1/(1+x)') {
            return 'geometricAlt';
        }
        
        if (normalized === 'x^2' || normalized === 'x**2') {
            return 'x2';
        }
        
        if (normalized === 'x^3' || normalized === 'x**3') {
            return 'x3';
        }
        
        console.log('未识别到函数类型，normalized:', normalized);
        return null;
    }
    
    computeAnalyticalDerivatives(funcType, x0, maxOrder) {
        const derivatives = [];
        
        for (let n = 0; n <= maxOrder; n++) {
            let derivative;
            
            switch (funcType) {
                case 'exp':
                    derivative = Math.exp(x0);
                    break;
                    
                case 'pow2':
                    derivative = Math.pow(Math.log(2), n) * Math.pow(2, x0);
                    break;
                    
                case 'sin':
                    derivative = Math.sin(x0 + n * Math.PI / 2);
                    break;
                    
                case 'cos':
                    derivative = Math.cos(x0 + n * Math.PI / 2);
                    break;
                    
                case 'ln1plusx':
                    if (n === 0) {
                        derivative = Math.log(1 + x0);
                    } else {
                        const sign = (n % 2 === 0) ? -1 : 1;
                        let factorial = 1;
                        for (let i = 1; i < n; i++) {
                            factorial *= i;
                        }
                        derivative = sign * factorial / Math.pow(1 + x0, n);
                    }
                    break;
                    
                case 'lnx':
                    if (n === 0) {
                        derivative = Math.log(x0);
                    } else {
                        const sign = (n % 2 === 0) ? -1 : 1;
                        let factorial = 1;
                        for (let i = 1; i < n; i++) {
                            factorial *= i;
                        }
                        derivative = sign * factorial / Math.pow(x0, n);
                    }
                    break;
                    
                case 'geometric':
                    if (n === 0) {
                        derivative = 1 / (1 - x0);
                    } else {
                        let factorial = 1;
                        for (let i = 1; i <= n; i++) {
                            factorial *= i;
                        }
                        derivative = factorial / Math.pow(1 - x0, n + 1);
                    }
                    break;
                    
                case 'geometricAlt':
                    if (n === 0) {
                        derivative = 1 / (1 + x0);
                    } else {
                        const sign = (n % 2 === 0) ? 1 : -1;
                        let factorial = 1;
                        for (let i = 1; i <= n; i++) {
                            factorial *= i;
                        }
                        derivative = sign * factorial / Math.pow(1 + x0, n + 1);
                    }
                    break;
                    
                case 'x2':
                    if (n === 0) derivative = x0 * x0;
                    else if (n === 1) derivative = 2 * x0;
                    else if (n === 2) derivative = 2;
                    else derivative = 0;
                    break;
                    
                case 'x3':
                    if (n === 0) derivative = x0 * x0 * x0;
                    else if (n === 1) derivative = 3 * x0 * x0;
                    else if (n === 2) derivative = 6 * x0;
                    else if (n === 3) derivative = 6;
                    else derivative = 0;
                    break;
                    
                default:
                    return null;
            }
            
            derivatives.push(derivative);
        }
        
        console.log('解析导数:', derivatives);
        return derivatives;
    }
    
    getCentralDifferenceCoefficients(n) {
        const coefficients = {
            0: [[1], 1],
            1: [[-1, 0, 1], 2],
            2: [[1, -2, 1], 1],
            3: [[-1, 2, 0, -2, 1], 2],
            4: [[1, -4, 6, -4, 1], 1],
            5: [[-1, 4, -5, 0, 5, -4, 1], 2],
            6: [[1, -6, 15, -20, 15, -6, 1], 1],
            7: [[-1, 6, -14, 14, 0, -14, 14, -6, 1], 2],
            8: [[1, -8, 28, -56, 70, -56, 28, -8, 1], 1],
            9: [[-1, 8, -28, 56, -70, 0, 70, -56, 28, -8, 1], 2],
            10: [[1, -10, 45, -120, 210, -252, 210, -120, 45, -10, 1], 1],
            11: [[-1, 10, -45, 120, -210, 252, 0, -252, 210, -120, 45, -10, 1], 2],
            12: [[1, -12, 66, -220, 495, -792, 924, -792, 495, -220, 66, -12, 1], 1],
            13: [[-1, 12, -66, 220, -495, 792, -924, 0, 924, -792, 495, -220, 66, -12, 1], 2],
            14: [[1, -14, 91, -364, 1001, -2002, 3003, -3432, 3003, -2002, 1001, -364, 91, -14, 1], 1],
            15: [[-1, 14, -91, 364, -1001, 2002, -3003, 3432, 0, -3432, 3003, -2002, 1001, -364, 91, -14, 1], 2],
            16: [[1, -16, 120, -560, 1820, -4368, 8008, -11440, 12870, -11440, 8008, -4368, 1820, -560, 120, -16, 1], 1],
            17: [[-1, 16, -120, 560, -1820, 4368, -8008, 11440, -12870, 0, 12870, -11440, 8008, -4368, 1820, -560, 120, -16, 1], 2],
            18: [[1, -18, 153, -816, 3060, -8568, 18564, -31824, 43758, -48620, 43758, -31824, 18564, -8568, 3060, -816, 153, -18, 1], 1],
            19: [[-1, 18, -153, 816, -3060, 8568, -18564, 31824, -43758, 48620, 0, -48620, 43758, -31824, 18564, -8568, 3060, -816, 153, -18, 1], 2],
            20: [[1, -20, 190, -1140, 4845, -15504, 38760, -77520, 125970, -167960, 184756, -167960, 125970, -77520, 38760, -15504, 4845, -1140, 190, -20, 1], 1]
        };
        
        if (n <= 20) {
            return coefficients[n];
        }
        
        return this.generateBinomialCoefficients(n);
    }
    
    generateBinomialCoefficients(n) {
        const coeffs = [];
        for (let k = 0; k <= n; k++) {
            const sign = (k % 2 === 0) ? 1 : -1;
            coeffs.push(sign * this.binomialCoefficient(n, k));
        }
        
        if (n % 2 === 1) {
            const extended = [];
            for (let i = 0; i < coeffs.length; i++) {
                if (i === Math.floor(n / 2)) {
                    extended.push(coeffs[i] / 2);
                    extended.push(0);
                    extended.push(-coeffs[i] / 2);
                } else if (i < Math.floor(n / 2)) {
                    extended.push(coeffs[i]);
                } else if (i > Math.floor(n / 2)) {
                    extended.push(coeffs[i]);
                }
            }
            return [extended, 1];
        }
        
        return [coeffs, 1];
    }
    
    binomialCoefficient(n, k) {
        if (k === 0 || k === n) return 1;
        if (k > n - k) k = n - k;
        
        let result = 1;
        for (let i = 0; i < k; i++) {
            result *= (n - i);
            result /= (i + 1);
        }
        return result;
    }
    
    computeNthDerivative(func, x, n, h) {
        if (n === 0) {
            try {
                return func(x);
            } catch (e) {
                return NaN;
            }
        }
        
        const [coeffs, divisor] = this.getCentralDifferenceCoefficients(n);
        const halfPoints = Math.floor(coeffs.length / 2);
        
        let sum = 0;
        let validPoints = 0;
        
        for (let i = 0; i < coeffs.length; i++) {
            const offset = (i - halfPoints) * h;
            const xi = x + offset;
            
            try {
                const val = func(xi);
                if (isFinite(val)) {
                    sum += coeffs[i] * val;
                    validPoints++;
                }
            } catch (e) {
                console.warn(`计算点 xi=${xi} 时出错:`, e);
            }
        }
        
        if (validPoints < coeffs.length) {
            console.warn(`导数计算: 只有 ${validPoints}/${coeffs.length} 个有效点`);
        }
        
        const hPower = Math.pow(h, n);
        const result = sum / (divisor * hPower);
        
        return result;
    }
    
    getOptimalStepSize(n) {
        const eps = 1e-16;
        const baseH = 0.01;
        
        if (n === 0) return 1;
        
        const theoreticalOptimal = Math.pow(eps, 1 / (n + 2));
        const practicalH = Math.max(theoreticalOptimal * 1000, baseH / Math.pow(2, Math.max(0, n - 3)));
        
        return Math.min(Math.max(practicalH, 1e-5), 0.1);
    }
    
    computeDerivativeWithValidation(func, x, n) {
        const baseH = this.getOptimalStepSize(n);
        
        const results = [];
        const hs = [];
        
        for (let i = 0; i < 3; i++) {
            const h = baseH * Math.pow(2, i);
            hs.push(h);
            try {
                const val = this.computeNthDerivative(func, x, n, h);
                results.push(val);
            } catch (e) {
                results.push(NaN);
            }
        }
        
        const validResults = results.filter(r => isFinite(r) && !isNaN(r));
        
        if (validResults.length === 0) {
            console.warn(`导数 ${n}: 所有计算结果无效，返回0`);
            return 0;
        }
        
        if (validResults.length >= 2) {
            const h1 = hs[0];
            const h2 = hs[1];
            const r1 = results[0];
            const r2 = results[1];
            
            if (isFinite(r1) && isFinite(r2) && h1 !== h2) {
                const ratio = h2 / h1;
                const p = 2;
                const factor = Math.pow(ratio, p);
                
                if (factor !== 1) {
                    const extrapolated = (factor * r1 - r2) / (factor - 1);
                    if (isFinite(extrapolated)) {
                        return extrapolated;
                    }
                }
            }
        }
        
        return validResults[validResults.length - 1];
    }
    
    precomputeDerivatives(func, x0, maxOrder, funcStr) {
        const funcType = this.recognizeFunction(funcStr);
        
        if (funcType) {
            console.log(`识别到函数类型: ${funcType}，使用解析导数`);
            const analyticalDerivatives = this.computeAnalyticalDerivatives(funcType, x0, maxOrder);
            if (analyticalDerivatives) {
                return analyticalDerivatives;
            }
        }
        
        console.log('未识别到常见函数，使用数值导数');
        
        const derivatives = [];
        
        for (let n = 0; n <= maxOrder; n++) {
            let derivative;
            
            if (n === 0) {
                try {
                    derivative = func(x0);
                } catch (e) {
                    console.error('计算函数值失败:', e);
                    derivative = 0;
                }
            } else {
                derivative = this.computeDerivativeWithValidation(func, x0, n);
            }
            
            if (!isFinite(derivative) || isNaN(derivative)) {
                console.warn(`导数 ${n} 计算结果无效，使用备用方法`);
                const h = this.getOptimalStepSize(n) * 5;
                derivative = this.computeNthDerivative(func, x0, n, h);
            }
            
            if (Math.abs(derivative) < 1e-6) {
                derivative = 0;
            }
            
            if (!isFinite(derivative) || Math.abs(derivative) > 1e10) {
                console.warn(`导数 ${n} 数值异常，设置为0`);
                derivative = 0;
            }
            
            derivatives.push(derivative);
        }
        
        console.log('预计算的导数:', derivatives);
        
        this.validateDerivatives(derivatives, func, x0);
        
        return derivatives;
    }
    
    validateDerivatives(derivatives, func, x0) {
        try {
            const f0 = func(x0);
            
            if (Math.abs(f0 - 1) < 1e-6 || Math.abs(f0 + 1) < 1e-6) {
                for (let n = 1; n < derivatives.length; n += 2) {
                    if (Math.abs(derivatives[n]) > 1e-3) {
                        console.log(`注意: 奇数阶导数 ${n} = ${derivatives[n]}，可能是三角函数`);
                    }
                }
            }
        } catch (e) {
        }
    }
    
    computeTaylorSeriesWithDerivatives(derivatives, x0, x, order) {
        let result = 0;
        let factorial = 1;
        const dx = x - x0;
        
        for (let n = 0; n <= order && n < derivatives.length; n++) {
            if (n > 0) factorial *= n;
            
            const derivative = derivatives[n];
            
            if (!isNaN(derivative) && isFinite(derivative)) {
                const term = (derivative * Math.pow(dx, n)) / factorial;
                
                if (isFinite(term)) {
                    result += term;
                }
            }
        }
        
        return result;
    }
    
    generateDataPoints() {
        const funcStr = document.getElementById('functionInput').value;
        const x0 = parseFloat(document.getElementById('expandPoint').value);
        const order = parseInt(document.getElementById('order').value);
        const xMin = parseFloat(document.getElementById('xMin').value);
        const xMax = parseFloat(document.getElementById('xMax').value);
        
        const func = this.parseFunction(funcStr);
        if (!func) {
            alert('函数表达式无效，请检查输入');
            return null;
        }
        
        console.log(`计算函数: ${funcStr}, 展开点: ${x0}, 阶数: ${order}`);
        const derivatives = this.precomputeDerivatives(func, x0, order, funcStr);
        
        const points = [];
        const numPoints = 500;
        const step = (xMax - xMin) / numPoints;
        
        for (let i = 0; i <= numPoints; i++) {
            const x = xMin + i * step;
            try {
                const yOriginal = func(x);
                const yTaylor = this.computeTaylorSeriesWithDerivatives(derivatives, x0, x, order);
                
                points.push({
                    x: x,
                    original: isFinite(yOriginal) ? yOriginal : null,
                    taylor: isFinite(yTaylor) ? yTaylor : null
                });
            } catch (e) {
                points.push({
                    x: x,
                    original: null,
                    taylor: null
                });
            }
        }
        
        return {
            points: points,
            func: func,
            x0: x0,
            order: order
        };
    }
    
    drawAxes(yMin, yMax, xMin, xMax) {
        const ctx = this.ctx;
        const width = this.canvasWidth;
        const height = this.canvasHeight;
        const padding = 50;
        
        const xScale = (width - 2 * padding) / (xMax - xMin);
        const yScale = (height - 2 * padding) / (yMax - yMin);
        
        ctx.strokeStyle = '#e1e5e9';
        ctx.lineWidth = 1;
        
        for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x++) {
            const screenX = padding + (x - xMin) * xScale;
            ctx.beginPath();
            ctx.moveTo(screenX, padding);
            ctx.lineTo(screenX, height - padding);
            ctx.stroke();
        }
        
        for (let y = Math.ceil(yMin); y <= Math.floor(yMax); y++) {
            const screenY = height - padding - (y - yMin) * yScale;
            ctx.beginPath();
            ctx.moveTo(padding, screenY);
            ctx.lineTo(width - padding, screenY);
            ctx.stroke();
        }
        
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        
        if (yMin <= 0 && yMax >= 0) {
            const yAxisY = height - padding - (0 - yMin) * yScale;
            ctx.beginPath();
            ctx.moveTo(padding, yAxisY);
            ctx.lineTo(width - padding, yAxisY);
            ctx.stroke();
        }
        
        if (xMin <= 0 && xMax >= 0) {
            const xAxisX = padding + (0 - xMin) * xScale;
            ctx.beginPath();
            ctx.moveTo(xAxisX, padding);
            ctx.lineTo(xAxisX, height - padding);
            ctx.stroke();
        }
        
        ctx.fillStyle = '#666';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        
        for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x++) {
            const screenX = padding + (x - xMin) * xScale;
            const yAxisY = height - padding - (0 - yMin) * yScale;
            ctx.fillText(x.toString(), screenX, yAxisY + 15);
        }
        
        ctx.textAlign = 'right';
        for (let y = Math.ceil(yMin); y <= Math.floor(yMax); y++) {
            if (y !== 0) {
                const screenY = height - padding - (y - yMin) * yScale;
                const xAxisX = padding + (0 - xMin) * xScale;
                ctx.fillText(y.toString(), xAxisX - 10, screenY + 4);
            }
        }
        
        return {
            xScale: xScale,
            yScale: yScale,
            padding: padding
        };
    }
    
    drawCurve(points, transform, yMin, yMax, xMin, order = null) {
        const ctx = this.ctx;
        const { xScale, yScale, padding } = transform;
        const width = this.canvasWidth;
        const height = this.canvasHeight;
        
        ctx.strokeStyle = '#3498db';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        
        let started = false;
        for (const point of points) {
            if (point.original === null) {
                started = false;
                continue;
            }
            
            const screenX = padding + (point.x - xMin) * xScale;
            const screenY = height - padding - (point.original - yMin) * yScale;
            
            if (screenY < padding || screenY > height - padding) {
                started = false;
                continue;
            }
            
            if (!started) {
                ctx.moveTo(screenX, screenY);
                started = true;
            } else {
                ctx.lineTo(screenX, screenY);
            }
        }
        ctx.stroke();
        
        if (order !== null) {
            ctx.strokeStyle = '#e74c3c';
            ctx.lineWidth = 2;
            ctx.beginPath();
            started = false;
            
            for (const point of points) {
                if (point.taylor === null) {
                    started = false;
                    continue;
                }
                
                const screenX = padding + (point.x - xMin) * xScale;
                const screenY = height - padding - (point.taylor - yMin) * yScale;
                
                if (screenY < padding || screenY > height - padding) {
                    started = false;
                    continue;
                }
                
                if (!started) {
                    ctx.moveTo(screenX, screenY);
                    started = true;
                } else {
                    ctx.lineTo(screenX, screenY);
                }
            }
            ctx.stroke();
        }
    }
    
    drawExpandPoint(x0, func, transform, yMin, yMax, xMin) {
        const ctx = this.ctx;
        const { xScale, yScale, padding } = transform;
        const width = this.canvasWidth;
        const height = this.canvasHeight;
        
        try {
            const y0 = func(x0);
            if (isFinite(y0)) {
                const screenX = padding + (x0 - xMin) * xScale;
                const screenY = height - padding - (y0 - yMin) * yScale;
                
                ctx.beginPath();
                ctx.arc(screenX, screenY, 8, 0, Math.PI * 2);
                ctx.fillStyle = '#2ecc71';
                ctx.fill();
                ctx.strokeStyle = 'white';
                ctx.lineWidth = 2;
                ctx.stroke();
                
                ctx.fillStyle = '#2ecc71';
                ctx.font = 'bold 12px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(`x₀ = ${x0}`, screenX, screenY - 15);
            }
        } catch (e) {
            console.error('绘制展开点错误:', e);
        }
    }
    
    calculateError(points) {
        let maxError = 0;
        let totalError = 0;
        let validPoints = 0;
        
        for (const point of points) {
            if (point.original !== null && point.taylor !== null && 
                isFinite(point.original) && isFinite(point.taylor)) {
                const error = Math.abs(point.original - point.taylor);
                if (error > maxError) maxError = error;
                totalError += error;
                validPoints++;
            }
        }
        
        const avgError = validPoints > 0 ? totalError / validPoints : 0;
        
        return {
            maxError: maxError,
            avgError: avgError
        };
    }
    
    updateGraph() {
        const data = this.generateDataPoints();
        if (!data) return;
        
        const { points, func, x0, order } = data;
        const xMin = parseFloat(document.getElementById('xMin').value);
        const xMax = parseFloat(document.getElementById('xMax').value);
        const yMin = parseFloat(document.getElementById('yMin').value);
        const yMax = parseFloat(document.getElementById('yMax').value);
        
        this.ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
        
        this.ctx.fillStyle = '#fafbfc';
        this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        
        const transform = this.drawAxes(yMin, yMax, xMin, xMax);
        this.drawCurve(points, transform, yMin, yMax, xMin, order);
        this.drawExpandPoint(x0, func, transform, yMin, yMax, xMin);
        
        const error = this.calculateError(points);
        document.getElementById('maxError').textContent = error.maxError.toFixed(6);
        document.getElementById('avgError').textContent = error.avgError.toFixed(6);
        
        this.updateFormula(order);
    }
    
    updateFormula(order) {
        const funcStr = document.getElementById('functionInput').value;
        const x0 = parseFloat(document.getElementById('expandPoint').value);
        
        let formula = `f(x) ≈ `;
        
        for (let n = 0; n <= order; n++) {
            if (n === 0) {
                formula += `f(${x0})`;
            } else {
                let derivNotation = '';
                if (n === 1) {
                    derivNotation = "f'";
                } else if (n === 2) {
                    derivNotation = "f''";
                } else {
                    derivNotation = `f⁽${n}⁾`;
                }
                
                const term = n === 1 ? 
                    ` + ${derivNotation}(${x0})(x-${x0})` :
                    ` + ${derivNotation}(${x0})(x-${x0})^${n}/${n}!`;
                formula += term;
            }
        }
        
        if (order > 5) {
            formula = formula.substring(0, 100) + '...';
        }
        
        document.getElementById('taylorFormula').textContent = formula;
    }
    
    toggleAnimation() {
        if (this.isAnimating) {
            this.stopAnimation();
        } else {
            this.startAnimation();
        }
    }
    
    startAnimation() {
        this.isAnimating = true;
        document.getElementById('animateBtn').textContent = '停止动画';
        document.getElementById('animateBtn').classList.add('primary-btn');
        document.getElementById('animateBtn').classList.remove('secondary-btn');
        
        let currentOrder = 0;
        const maxOrder = parseInt(document.getElementById('order').value);
        
        this.animationInterval = setInterval(() => {
            if (currentOrder > maxOrder) {
                currentOrder = 0;
            }
            
            document.getElementById('order').value = currentOrder;
            document.querySelector('.order-value').textContent = currentOrder;
            this.updateGraph();
            
            currentOrder++;
        }, 800);
    }
    
    stopAnimation() {
        this.isAnimating = false;
        document.getElementById('animateBtn').textContent = '动画演示';
        document.getElementById('animateBtn').classList.remove('primary-btn');
        document.getElementById('animateBtn').classList.add('secondary-btn');
        
        if (this.animationInterval) {
            clearInterval(this.animationInterval);
            this.animationInterval = null;
        }
    }
    
    resetDefaults() {
        document.getElementById('functionInput').value = 'sin(x)';
        document.getElementById('expandPoint').value = '0';
        document.getElementById('order').value = '3';
        document.querySelector('.order-value').textContent = '3';
        document.getElementById('xMin').value = '-5';
        document.getElementById('xMax').value = '5';
        document.getElementById('yMin').value = '-3';
        document.getElementById('yMax').value = '3';
        
        this.updateGraph();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new TaylorSeriesVisualizer();
});
