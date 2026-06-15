/**
 * Core Algorithm Suite
 * Run this code to evaluate outputs inside the container terminal!
 */

console.log("🚀 Initializing execution runner...");

// 1. Let's calculate Fibonacci Sequence
function fibonacci(n) {
  const seq = [0, 1];
  for (let i = 2; i < n; i++) {
    seq.push(seq[i - 1] + seq[i - 2]);
  }
  return seq;
}

const fibCount = 10;
console.log(`
📊 Fibonacci sequence (first ${fibCount} figures):`);
console.log(fibonacci(fibCount));

// 2. Compute factorial recursively
function factorial(v) {
  if (v <= 1) return 1;
  return v * factorial(v - 1);
}

const factNumber = 6;
console.log(`
🧬 Recursive Factorial of ${factNumber}:`);
console.log(`${factNumber}! = ${factorial(factNumber)}`);

console.log("\n✅ Script compilation evaluated successfully with exit code 0.");
