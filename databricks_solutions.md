# Databricks Coding Solutions (InterviewDB)

My solutions to the coding problems in the InterviewDB Databricks bank, copied from the editor (tests removed). Saved Nov 16, 2026.

## 1. Optimal Commute Path

```python
from collections import deque
import heapq

def optimal_commute(grid, modes, costs, times):
	# given 2d matrix grid
	# given modes, cost, and time of transport
	# return fastest mode
	# if multiple, return least cost
	# commuter can only travel along their mode
	# only horz and vert

	# sol:
	# graph problem, shortest path alg
	# path value = time, then cost
	# spa bfs kinda alg, keep track of min

	# follow up, use more that 1 mode?
	# turns into djisktra alg
	# only 1 path, shortest path
	# can use any modes
	# modes are weifghted based on time, cost
	# src -> dest
	# push neighbors to heap
	# pop smallest one ... then push neighbros

	n, m = len(grid), len(grid[0])
	dirs = [(0, 1), (0, -1), (1, 0), (-1, 0)]
	src = (-1, -1)

	for i in range(n):
		for j in range(m):
			if grid[i][j] == "S":
				src = (i, j)
	
	if src == (-1, -1):
		raise ValueError("Source not found")
	
	heap = [(0, 0,) + src]
	seen = set()
	
	while heap:
		time, cost, r, c = heapq.heappop(heap)

		if (r, c) in seen:
			continue

		if grid[r][c] == "D":
			return (time, cost)
		
		seen.add((r, c))

		for dr, dc in dirs:
			nr, nc = r + dr, c + dc

			if 0 <= nr < n and 0 <= nc < m and (nr, nc) not in seen and grid[nr][nc] != "X":
				if grid[nr][nc] == "D":
					heapq.heappush(heap, (time, cost, nr, nc))
				else:
					idx = grid[nr][nc] - 1
					heapq.heappush(heap, (time + times[idx], cost + costs[idx], nr, nc))
	
	return (-1, -1)
```

## 2. CIDR

```python
def generate_cidr(ip, n):
    def ip_to_int(ip):
        parts = ip.split(".")
        val = 0
        for part in parts:
            val <<= 8
            val |= int(part)

        return val

    def int_to_ip(val):
        parts = []
        for _ in range(4):
            part = val & 255
            parts.append(str(part))
            val >>= 8

        return ".".join(reversed(parts))

    start = ip_to_int(ip)
    count = 0
    res = []

    while count < n:
        size = start & -start if start > 0 else 1 << 32

        while count + size > n:
            size >>= 1

        cidr_part = (32 - (size.bit_length() - 1))
        start_ip = int_to_ip(start)
        res.append(f"{start_ip}/{cidr_part}")

        start += size
        count += size

    return res

def check_ip(rules, ip):
    def ip_to_int(ip):
        parts = ip.split(".")
        val = 0
        for part in parts:
            val <<= 8
            val |= int(part)

        return val

    target_ip_int = ip_to_int(ip)

    for outcome, block in rules:
        if "/" not in block:
            block += "/32"

        rule_ip, cidr_block = block.split("/")
        rule_ip_int = ip_to_int(rule_ip)
        free_bits = 32 - int(cidr_block)

        if (target_ip_int >> free_bits) == (rule_ip_int >> free_bits):
            return outcome

    return "DENY"
```

## 3. MockHashMap Class Design

```python
from collections import deque

class MockHashMap:
    def __init__(self):
        self.map = {}
        self.put_q = [(0, 0)] * 300
        self.get_q = [(0, 0)] * 300
    
    def load_helper(self, timestamp, q):
        idx = timestamp % 300
        ts, count = q[idx]
        
        if ts != timestamp:
            q[idx] = [timestamp, 1]
        else:
            q[idx] = [ts, count + 1]

    def put(self, key, val, timestamp):
        self.load_helper(timestamp, self.put_q)

        self.map[key] = val
    
    def get(self, key, timestamp):
        self.load_helper(timestamp, self.get_q)

        if key not in self.map:
            raise KeyError(f"Key {key} not found")
        
        return self.map[key]
    
    def measure_helper(self, timestamp, q):
        load = 0
        for ts, count in q:
            if ts > timestamp - 300:
                load += count
        
        return load
    
    def measure_put_load(self, timestamp):
        return self.measure_helper(timestamp, self.put_q) / 300
    
    def measure_get_load(self, timestamp):
        return self.measure_helper(timestamp, self.get_q) / 300
```

## 4. Lazy Array

```python
class LazyArray:
    def __init__(self, arr, funcs=None):
        self.arr = arr
        self.funcs = funcs or []
        self.cache = {}
    
    def map(self, func):
        return LazyArray(self.arr, self.funcs + [func])
    
    def index_of(self, target):
        for i, val in enumerate(self.arr):
            if i not in self.cache:
                for func in self.funcs:
                    val = func(val)

                self.cache[i] = val

            if self.cache[i] == target:
                return i
        
        return -1
```

## 5. Encoder (RLE / Bit-Packing)

```python
class RLE:
    def __init__(self, value, count):
        self.value = value
        self.count = count

    def encode(self):
        return f"RLE[{self.value}, {self.count}]"

    def __repr__(self):
        return self.encode()

class BP:
    def __init__(self, values):
        self.values = list(values)

    def encode(self):
        return f"BP{self.values}"

    def __repr__(self):
        return self.encode()

class Encoder:
    def __init__(self):
        self.buffer = []
        self.rle_valid = True
        self.encoding = []

    def append(self, value):
        if len(self.buffer) >= 8:
            if self.rle_valid and value != self.buffer[-1]:
                # ended a rle run, clear and start new one with val
                self.encoding.append(RLE(self.buffer[0], len(self.buffer)))
                self.buffer = []
                self.rle_valid = True

            elif not self.rle_valid:
                # ended a bp run, clear and start new one with val
                self.encoding.append(BP(self.buffer))
                self.buffer = []
                self.rle_valid = True

        else:
            if len(self.buffer) > 0 and value != self.buffer[-1]:
                self.rle_valid = False
            
        self.buffer.append(value)

    def finish(self):
        if self.buffer:
            if self.rle_valid:
                self.encoding.append(RLE(self.buffer[0], len(self.buffer)))
            else:
                self.encoding.append(BP(self.buffer))

            self.buffer = []
            self.rle_valid = True
        
        return self.encoding

class Decoder:
    def __init__(self):
        self.decoding = []

    def decode(self, runs):
        for run in runs:
            if isinstance(run, RLE):
                self.decoding += [run.value] * run.count
            else:
                self.decoding += run.values

        return self.decoding
```

## 6. Path Between Nodes (Fibonacci tree)

```python
def fib_path(order, start, end):
    # fib tree, kinda acts like a bst
    # n-2 is left child, n-1 is right child
    # so we know the general arrangement of nodes
    # want to find path from start to end
    # root -> start, then root -> end
    # then do some combining

    size = [0] * (order + 1)
    size[1] = 1

    for k in range(2, order + 1):
        size[k] = size[k-1] + size[k-2] + 1
    
    def path(curr, cur_ord, target):
        if curr == target:
            return []
        
        if target <= curr + size[cur_ord-2]:
            return ["L"] + path(curr + 1, cur_ord - 2, target)
        
        else:
            return ["R"] + path(curr + 1 + size[cur_ord-2], cur_ord - 1, target)
    
    s_path = path(0, order, start)
    e_path = path(0, order, end)
    idx = 0

    while idx < len(s_path) and idx < len(e_path) and s_path[idx] == e_path[idx]:
        idx += 1
    
    s_path, e_path = s_path[idx:], e_path[idx:]
    final_path = ["U"] * len(s_path) + e_path
    
    return "".join(final_path)
```

## 7. Modified Tic Tac Toe

```python
class Game:
    def __init__(self, num_rows, num_cols, num_connecting_tokens):
        self.n, self.m = num_rows, num_cols
        self.board = [["."] * num_cols for _ in range(num_rows)]
        self.win_cond = num_connecting_tokens
        self.turn = 0
        self.dirs = [(1, 0), (0, 1), (1, 1), (1, -1)]

    def play(self, row, col):
        tok = "XO"[self.turn]
        self.board[row][col] = tok
        print(self.to_string())

        for dr, dc in self.dirs:
            cur_toks = 1
            for sign in 1, -1:
                ndr, ndc = sign * dr, sign * dc
                nr, nc = row + ndr, col + ndc
                while 0 <= nr < self.n and 0 <= nc < self.m and self.board[nr][nc] == tok:
                    cur_toks += 1
                    nr, nc = nr + ndr, nc + ndc

            if cur_toks >= self.win_cond:
                print(f"Player {self.turn + 1} won")
                return

        self.turn ^= 1

    def to_string(self):
        res = ""

        for row in self.board:
            res += " ".join(row) + "\n"

        return res
```

## 8. Permutation Query

```python
from collections import defaultdict

def anagram_index(lookup, query):
    if len(lookup) < len(query):
        return -1
    
    diff = defaultdict(int)

    for i, c in enumerate(query):
        diff[c] -= 1
        diff[lookup[i]] += 1
    
    chars_needed = 0

    for key, val in diff.items():
        if val != 0:
            chars_needed += 1
    
    l, r = 0, len(query)
    
    def update(char, change):
        pre = diff[char]
        diff[char] += change
        post = diff[char]

        if pre == 0:
            return 1
        
        if post == 0:
            return -1

        return 0
    
    while chars_needed > 0:
        if r == len(lookup):
            return -1
        
        chars_needed += update(lookup[l], -1)
        chars_needed += update(lookup[r], 1)

        l += 1
        r += 1
    
    return l
```

## 9. Customer Revenue Management API

> Work in progress — `get_top_k_revenue` not implemented yet.

```python
import heapq
from collections import deque, defaultdict

class RevenueSystem:
    def __init__(self):
        self.rev = {}
        self.cid = 0
    
    def insert(revenue, referrer_id=None):
        if referrer_id:
            if referrer_id not in self.rev:
                raise ValueError("Referrer ID not found")
            
            self.rev[referrer_id] += revenue
        
        self.rev[self.cid] = revenue
        prev = self.cid
        self.cid += 1
        
        return prev
    
    def get_top_k_revenue():
        pass 
```

## 10. Server Failover (Circuit Breaker)

```python
# simulate circuit breaker
# primary server and secondary server
# if primary fails, retry with secondary
# if server fails consec certain # times, directly rejected
# after rejected certain num of times, should be eligible for retry

class ServerFailover:
    def __init__(self, failure_threshold, reject_limit):
        self.fail_limit, self.reject_limit = failure_threshold, reject_limit
        self.names = ["primary", "secondary"]
        self.fails = [0, 0]
        self.rejects = [0, 0]
        self.broken = [False, False]

    def request(self, primary_up, secondary_up):
        up = [primary_up, secondary_up]
        tried = False
        for i in range(2):
            if self.broken[i]:
                self.rejects[i] += 1
                if self.rejects[i] == self.reject_limit:
                    self.broken[i] = False
                    self.fails[i] = 0
                    self.rejects[i] = 0

                continue
            
            tried = True
            if up[i]:
                self.fails[i] = 0
                return self.names[i]
            
            self.fails[i] += 1
            if self.fails[i] == self.fail_limit:
                self.broken[i] = True
        
        return "failed" if tried else "rejected"
```

## 11. Snapshot Interface

```python
class SnapshotSet:
    # iter over elements of a set
    # at specific moment in time
    # iterator returns snapshot of elems at the time the method was called
    def __init__(self):
        self.history = {}
        self.all_elems = [] 
        self.time = 0

    def contains(self, e):
        return e in self.history and self.history[e][-1][1] is None

    def add(self, e):
        self.time += 1
        if self.contains(e):
            return
        if e not in self.history:
            self.history[e] = []
            self.all_elems.append(e)
        
        self.history[e].append([self.time, None])

    def remove(self, e):
        self.time += 1
        if not self.contains(e):
            return
        
        self.history[e][-1][1] = self.time

    def bin_search_was_in_set(self, e, t):
        l, r = 0, len(self.history[e]) - 1

        while l <= r:
            mid = (l + r) // 2
            start, end = self.history[e][mid]

            if t >= start and (end is None or t < end):
                return True
            
            elif t < start:
                r = mid - 1
            
            else:
                l = mid + 1
        
        return False
    
    def iterator(self):
        t = self.time
        n = len(self.all_elems)

        def it():
            for i in range(n):
                e = self.all_elems[i]
                if self.bin_search_was_in_set(e, t):
                    yield e 

        return it()
```

## 12. Interval Range

```python
def interval_range(ref, src, cover, index):
    # given refererence and source string
    # src is encoded aslist of half-open intervals over ref
    # each (start, end) rep a block of chars from ref
    # inclusive of start, exclusive of end
    # concat blocks in order reconstructs src string
    # also given this list cover
    # given int idx that refers to pos in sr cstring
    # remove char at that pos, and return new cover list
    # -> insert intervals but modified

    # questions, is the cover list sorted?
    # inclusive/exclusive?
    
    # sol
    # go thru cover to find what block neds to be modified
    # once there, either +1 start, -1 end, or split interval in 2
    # rest blocks stay the same

    cur_idx = 0

    for i, (start, end) in enumerate(cover):
        size = end - start

        if cur_idx + size <= index:
            cur_idx += size
            continue
        
        elif start + 1 == end:
            cover.pop(i)
            break

        elif cur_idx == index:
            cover[i] = (start + 1, end)
            break

        elif cur_idx + size - 1 == index:
            cover[i] = (start, end - 1)
            break
        
        else:
            offset = index - cur_idx
            cover[i] = (start, start + offset)
            cover.insert(i + 1, (start + offset + 1, end))
            break
    
    return cover

def decode(ref, cover):
    return "".join(ref[s:e] for s, e in cover)
```

## 13. File Directory

> No solution yet — editor still has the default template.

## 14. Falling Block

```python
def falling_block(board, block, offset):
    # for block, find lowest 1 in each col
    # for board, at offset, find highest 1 in each col
    n, m = len(board), len(board[0])
    bn, bm = len(block), len(block[0])
    lowest_1s, highest_1s = [float('-inf')] * bm, [n] * bm
    empty_block = True

    for j in range(bm):
        for i in range(bn):
            if block[i][j] == 1:
                empty_block = False
                lowest_1s[j] = i
        
        for i in range(n - 1, -1, -1):
            if board[i][j+offset] == 1:
                highest_1s[j] = i
    
    if empty_block:
        return -1

    min_steps = float('inf')

    for j in range(bm):
        cur_steps = highest_1s[j] - lowest_1s[j]   
        min_steps = min(min_steps, cur_steps)
    
    starting_row = min_steps - 1

    for i in range(bn):
        for j in range(bm):
            if block[i][j] == 1:
                board[starting_row + i][offset+j] = 1
    
    return min_steps
```

## 15. String Interval Deletion

```python
import re

def str_interval_del(rle, intervals):
    merged = []
    for start, end in sorted(intervals):
        if merged and merged[-1][1] >= start:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    
    runs = re.findall(r"([a-z])(\d+)", rle)
    pos = 0
    res = []
    cur_idx = 0

    for char, num in runs:
        run_start, run_end = pos, pos + int(num)
        deleted = 0

        while cur_idx < len(merged) and merged[cur_idx][0] < run_end:
            start, end = merged[cur_idx]
            deleted += min(run_end, end) - max(run_start, start)

            if end <= run_end:
                cur_idx += 1
            else:
                break
        
        keep = int(num) - deleted

        if keep > 0:
            if res and res[-1][0] == char:
                res[-1][1] += keep
            else:
                res.append([char, keep]jj)
        
        pos = end
    
    out = ""
    for c, k in res:
        out += f"{c}{k}"
    
    return out
```

## 16. Dependencies (BuildTarget)

```python
from collections import defaultdict

def find_bottlenecks(root):
    step = {}

    def dfs(curr):
        if curr.name in step:
            return step[curr.name]

        if not curr.dependencies:
            step[curr.name] = 0
            return 0
        
        latest = 0
        for dep in curr.dependencies:
            latest = max(latest, dfs(dep))
        
        step[curr.name] = latest + 1
        return latest + 1
    
    dfs(root)

    count = defaultdict(int)

    for name, s in step.items():
        count[s] += 1
    
    bottlenecks = []

    for name, s in step.items():
        if count[s] == 1 and name != root.name:
            bottlenecks.append(name)
    
    return bottlenecks

class BuildTarget:
    def __init__(self, name, dependencies=None):
        self.name = name
        self.dependencies = dependencies or []
```

## 17. Group Connection

```python
import random 

def group_connection(groups):
    n = len(groups)

    if n <= 1:
        return []

    edges, nodes = [], []

    for i, group in enumerate(groups):
        for node in group:
            nodes.append((i, node))
    
    cur_group = 0
    visited = {0}

    while len(visited) < n:
        group, node = random.choice(nodes)

        if group == cur_group:
            continue
        
        if group not in visited:
            cur_node = random.choice(groups[cur_group])
            edges.append((cur_node, node))
            visited.add(group)
        
        cur_group = group
    
    return edges
```

## 18. Maximum Sum

```python
def maximum_sum(arr, k):
    # find max sum you can obtain by selecting elements
    # no 2 elements selected can be adjacent
    # for each elem x either take x or skip x
    # take if dp[i-2] + x > dp[i-1]
    # skip o.w.

    n = len(arr)

    def best(i):
        if i >= n:
            return 0 
        
        skip = best(i + 1)
        take = arr[i] + best(i + k)

        return max(skip, take)
    
    return best(0)
```
