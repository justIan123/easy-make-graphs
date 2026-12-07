# easy-make-graphs
    by using Plotly.js as a library
    made by claude

# usage
    <script src="https://cdn.jsdelivr.net/gh/justIan123/easy-make-graphs/plotly-easy.js"></script>
    <!-- BAR GRAPH -->
    <plotly-bar title="Bar" height=320 show-values>
        <bar name="italy" value=90>
        <bar name="america" value=100>
        <bar name="new zealand" value=90>
    </plotly-bar>

    <!-- HORIZONTAL BAR  -->
    <plotly-hbar title="Horizontal bar (sorted)" height=320 sort="desc" x-title="Score">
        <bar name="italy" value=90>
        <bar name="america" value=100>
        <bar name="new zealand" value=85>
        <bar name="japan" value=70 color="danger">
    </plotly-hbar>

    <!-- Grouped bars -->
    <plotly-bar title="Grouped bars (add 'stacked' to stack them)" height=320 legend="bottom">
        <bar name="italy" value=90 group="2025">
        <bar name="america" value=100 group="2025">
        <bar name="new zealand" value=90 group="2025">
        <bar name="italy" value=95 group="2026">
        <bar name="america" value=98 group="2026">
        <bar name="new zealand" value=105 group="2026">
    </plotly-bar>

    <!-- Pie Graph -->
    <plotly-pie title="Pie" height=320 show-labels legend="off">
        <slice name="italy" value=90>
        <slice name="america" value=100>
        <slice name="new zealand" value=90>
    </plotly-pie>

    <!-- Donut Graph -->
    <plotly-donut title="Donut" height=320 center="280" legend="bottom">
        <slice name="italy" value=90>
        <slice name="america" value=100>
        <slice name="new zealand" value=90>
    </plotly-donut>

    <!-- Multiple Lines Graph -->
    <plotly-line title="Multiple lines" height=320 markers x-title="Month" y-title="Sales" legend="bottom">
        <line name="2025" x="Jan,Feb,Mar,Apr,May,Jun" y="10,20,15,30,28,40">
        <line name="2026" data="Jan:12, Feb:25, Mar:30, Apr:35, May:45, Jun:60" color="success" dash="dash">
        <line name="Target" x="Jan,Feb,Mar,Apr,May,Jun" y="20,25,30,35,40,45" color="gray" dash="dot" markers=false>
    </plotly-line>

    <!-- Line Graph -->
    <plotly-line title="Line graph (smooth + fill)" height=320 smooth fill legend="off">
        <line name="Visitors" x="1,2,3,4,5,6,7,8" y="3,7,4,9,12,10,15,14" color="primary">
    </plotly-line>

    <!-- Scatter graph -->
    <plotly-scatter title="Scatter" height=320 x-title="Height" y-title="Weight" legend="bottom">
        <dots name="Group A" x="1,2,3,4,5,6" y="2,3.5,3,5,6.5,6">
        <dots name="Group B" x="1.5,2.5,3.5,4.5,5.5" y="5,4,6,3,2" symbol="diamond" size=12>
    </plotly-scatter>

    <!-- Buuble Graph -->
    <plotly-bubble title="Bubble plot" height=320 labels max-size=60 x-title="GDP" y-title="Happiness">
        <bubble name="Italy" x=30 y=70 size=60>
        <bubble name="America" x=80 y=65 size=330>
        <bubble name="New Zealand" x=20 y=85 size=5>
        <bubble name="Japan" x=55 y=75 size=125>
    </plotly-bubble>
