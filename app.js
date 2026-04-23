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
            let expression = funcStr
                .replace(/\^/g, '**')
                .replace(/e\*\*/g, 'Math.exp(')
                .replace(/pi/gi, 'Math.PI')
                .replace(/sin\(/g, 'Math.sin(')
                .replace(/cos\(/g, 'Math.cos(')
                .replace(/tan\(/g, 'Math.tan(')
                .replace(/asin\(/g, 'Math.asin(')
                .replace(/acos\(/g, 'Math.acos(')
                .replace(/atan\(/g, 'Math.atan(')
                .replace(/ln\(/g, 'Math.log(')
                .replace(/log\(/g, 'Math.log10(')
                .replace(/sqrt\(/g, 'Math.sqrt(')
                .replace(/abs\(/g, 'Math.abs(')
                .replace(/exp\(/g, 'Math.exp(');
            
            const mathExpMatch = expression.match(/Math\.exp\(\(/);
            if (mathExpMatch) {
                const startIndex = mathExpMatch.index;
                let openParens = 0;
                for (let i = startIndex; i < expression.length; i++) {
                    if (expression[i] === '(') openParens++;
                    else if (expression[i] === ')') {
                        openParens--;
                        if (openParens === 1) {
                            expression = expression.slice(0, i) + expression.slice(i + 1);
                            break;
                        }
                    }
                }
            }
            
            return new Function('x', `return ${expression};`);
        } catch (error) {
            console.error('函数解析错误:', error);
            return null;
        }
    }
    
    computeNumericalDerivative(func, x, n, h = 1e-5) {
        if (n === 0) return func(x);
        
        let factorial = 1;
        for (let i = 1; i <= n; i++) {
            factorial *= i;
        }
        
        let result = 0;
        for (let k = 0; k <= n; k++) {
            const sign = (k % 2 === 0) ? 1 : -1;
            const comb = this.binomialCoefficient(n, k);
            const xEval = x + (n - 2 * k) * h / 2;
            result += sign * comb * func(xEval);
        }
        
        return result / (Math.pow(h, n));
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
    
    computeTaylorSeries(func, x0, x, order) {
        let result = 0;
        let factorial = 1;
        const dx = x - x0;
        
        for (let n = 0; n <= order; n++) {
            if (n > 0) factorial *= n;
            
            try {
                const derivative = this.computeNumericalDerivative(func, x0, n);
                if (!isNaN(derivative) && isFinite(derivative)) {
                    result += (derivative * Math.pow(dx, n)) / factorial;
                }
            } catch (e) {
                console.error('导数计算错误:', e);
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
        
        const points = [];
        const numPoints = 500;
        const step = (xMax - xMin) / numPoints;
        
        for (let i = 0; i <= numPoints; i++) {
            const x = xMin + i * step;
            try {
                const yOriginal = func(x);
                const yTaylor = this.computeTaylorSeries(func, x0, x, order);
                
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
